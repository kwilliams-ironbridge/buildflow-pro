// BuildFlow data layer tests.
//
// These exist because "I added a customer and it did not save" reached a
// real device more than once. Every test here runs in about a second on a
// laptop, with no build, no simulator and no App Store.
//
// Run with:  npm run test
import { describe, it } from "node:test";
import assert from "node:assert/strict";

const api = await import("../utils/api.ts");
// Everything goes through api.ts so the test and the app share one store.

/** Clears the store and the in-memory cache between tests. */
async function fresh() {
  await api.deleteAllData();
}

describe("BuildFlow data layer", () => {
  it("a customer survives being written and read back", async () => {
  await fresh();
  const created = await api.createCustomer({
    name: "Shamon Carter-Williams",
    phone: "555-0100",
    email: "test@example.com",
    address: "123 Main St",
  });
  assert.ok(created.id, "createCustomer must return an id");

  const list = await api.listCustomers();
  assert.equal(list.length, 1, "the customer must appear in listCustomers");
  assert.equal(list[0].name, "Shamon Carter-Williams");
});

  it("a customer survives a cold start", async () => {
  await fresh();
  await api.createCustomer({
    name: "Cold Start Co",
    phone: "555-0101",
    email: "cold@example.com",
    address: "1 Restart Way",
  });

  // Drop the in-memory cache the way killing and reopening the app does.
  // If the write never reached disk, this is where it shows up.
  api.__dropCacheForTests();

  const list = await api.listCustomers();
  assert.equal(list.length, 1, "the record must be on disk, not just in memory");
  assert.equal(list[0].name, "Cold Start Co");
});

  it("two saves at once do not lose a record", async () => {
  await fresh();
  await Promise.all([
    api.createCustomer({ name: "A", phone: "1", email: "a@x.com", address: "a" }),
    api.createCustomer({ name: "B", phone: "2", email: "b@x.com", address: "b" }),
    api.createCustomer({ name: "C", phone: "3", email: "c@x.com", address: "c" }),
  ]);
  api.__dropCacheForTests();
  const list = await api.listCustomers();
  assert.equal(list.length, 3, "concurrent writes must not overwrite each other");
});

  it("estimate to job to invoice to paid", async () => {
  await fresh();
  const customer = await api.createCustomer({
    name: "Flow Test", phone: "555-0102", email: "flow@x.com", address: "2 Flow Rd",
  });

  const estimate = await api.createEstimate({
    customer_id: customer.id,
    title: "Kitchen remodel",
    line_items: [
      { description: "Labor", quantity: 10, unit_price: 75 },
      { description: "Materials", quantity: 1, unit_price: 1200 },
    ],
  });
  assert.equal(estimate.total, 1950, "estimate total must be quantity times price, summed");
  assert.equal(estimate.status, "draft");

  const approved = await api.approveEstimate(estimate.id);
  assert.equal(approved.status, "approved");

  const job = await api.createJob({
    customer_id: customer.id,
    title: "Kitchen remodel",
    scheduled_date: new Date().toISOString().split("T")[0],
    estimate_id: estimate.id,
  });
  assert.equal(job.status, "scheduled");

  const done = await api.updateJobStatus(job.id, "completed");
  assert.equal(done.status, "completed");

  const invoice = await api.createInvoice({
    customer_id: customer.id,
    job_id: job.id,
    line_items: [{ description: "Kitchen remodel", quantity: 1, unit_price: 1950 }],
  });
  assert.equal(invoice.total, 1950);
  assert.equal(invoice.balance_due, 1950);

  const part = await api.recordPayment(invoice.id, { amount: 950, payment_method: "cash" });
  assert.equal(part.amount_paid, 950);
  assert.equal(part.balance_due, 1000);
  assert.notEqual(part.status, "paid", "a partial payment must not mark the invoice paid");

  const full = await api.recordPayment(invoice.id, { amount: 1000, payment_method: "cash" });
  assert.equal(full.balance_due, 0);
  assert.equal(full.status, "paid", "paying the balance must mark the invoice paid");

  // And all of it must still be there after a restart.
  api.__dropCacheForTests();
  assert.equal((await api.listInvoices()).length, 1);
  assert.equal((await api.listJobs()).length, 1);
  assert.equal((await api.listEstimates()).length, 1);
});

  it("time entries attach to a job and survive", async () => {
  await fresh();
  const customer = await api.createCustomer({
    name: "Hours Co", phone: "555-0103", email: "h@x.com", address: "3 Hour Ln",
  });
  const job = await api.createJob({
    customer_id: customer.id,
    title: "Deck build",
    scheduled_date: new Date().toISOString().split("T")[0],
  });
  await api.addTimeEntry(job.id, {
    worker_name: "Crew", hours: 8, date: new Date().toISOString().split("T")[0],
  });

  api.__dropCacheForTests();
  const detail = await api.getJob(job.id);
  assert.equal(detail.time_entries.length, 1);
  assert.equal(detail.time_entries[0].hours, 8);
});

  it("the dashboard counts real records, not zero", async () => {
  await fresh();
  const customer = await api.createCustomer({
    name: "Dash Co", phone: "555-0104", email: "d@x.com", address: "4 Dash Ct",
  });
  await api.createEstimate({
    customer_id: customer.id,
    title: "Quote",
    line_items: [{ description: "Work", quantity: 1, unit_price: 500 }],
  });

  api.__dropCacheForTests();
  const dash = await api.getDashboard();
  assert.equal(dash.open_estimates.length, 1, "a draft estimate must show as open on the dashboard");
});

  it("every status change stamps when it happened", async () => {
    await fresh();
    const customer = await api.createCustomer({
      name: "Stamp Co", phone: "555-0105", email: "s@x.com", address: "5 Stamp St",
    });

    // Estimate: sent, then approved.
    const est = await api.createEstimate({
      customer_id: customer.id,
      title: "Deck",
      line_items: [{ description: "Work", quantity: 1, unit_price: 400 }],
    });
    assert.equal(est.sent_at, undefined, "a draft has not been sent");
    const sentEst = await api.sendEstimate(est.id);
    assert.ok(sentEst.sent_at, "sending must stamp sent_at");
    const okEst = await api.approveEstimate(est.id);
    assert.ok(okEst.approved_at, "approving must stamp approved_at");

    // Job: started, then completed.
    const job = await api.createJob({
      customer_id: customer.id,
      title: "Deck",
      scheduled_date: new Date().toISOString().split("T")[0],
    });
    assert.equal(job.started_at, undefined, "a scheduled job has not started");
    const running = await api.updateJobStatus(job.id, "in_progress");
    assert.ok(running.started_at, "starting must stamp started_at");
    const done = await api.updateJobStatus(job.id, "completed");
    assert.ok(done.completed_at, "completing must stamp completed_at");

    // Invoice: sent, part paid, paid in full.
    const inv = await api.createInvoice({
      customer_id: customer.id,
      line_items: [{ description: "Deck", quantity: 1, unit_price: 400 }],
    });
    const sentInv = await api.sendInvoice(inv.id);
    assert.ok(sentInv.sent_at, "sending must stamp sent_at");

    const part = await api.recordPayment(inv.id, { amount: 100, payment_method: "cash" });
    assert.equal(part.paid_at, undefined, "a partial payment must NOT stamp paid_at");

    const full = await api.recordPayment(inv.id, { amount: 300, payment_method: "cash" });
    assert.ok(full.paid_at, "clearing the balance must stamp paid_at");
    assert.equal(full.payments.length, 2, "both payments are kept");
    assert.ok(full.payments[0].created_at, "each payment records when it was entered");

    // And all of it survives a restart.
    api.__dropCacheForTests();
    const reloaded = await api.getInvoice(inv.id);
    assert.equal(reloaded.paid_at, full.paid_at, "the paid date must persist");
  });

  it("a corrupt data file does not throw, it starts empty", async () => {
  await fresh();
  await api.__writeRawForTests("{ this is not json");
  api.__dropCacheForTests();
  const list = await api.listCustomers();
  assert.deepEqual(list, [], "a damaged file must not crash the app");
});
});
