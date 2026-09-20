import { describe, it } from "node:test";
const api = await import("../utils/api.ts");
const localDb = await import("../utils/localDb.ts");
const fsStub = await import("./stubs/expo-file-system-legacy.mjs");
describe("x", () => {
  it("a", async () => {
    await api.deleteAllData();
    await api.createCustomer({name:"Cold Start Co",phone:"1",email:"c@x.com",address:"1 Restart Way"});
    localDb.__dropCacheForTests();
    console.log("A count", (await api.listCustomers()).length);
  });
  it("b", async () => {
    await api.deleteAllData();
    console.log("B after wipe, file:", (await fsStub.readAsStringAsync(fsStub.documentDirectory + "buildflow-data.json")).slice(0,80));
    await localDb.__writeRawForTests("{ this is not json");
    console.log("B after corrupt write, file:", (await fsStub.readAsStringAsync(fsStub.documentDirectory + "buildflow-data.json")).slice(0,80));
    localDb.__dropCacheForTests();
    const list = await api.listCustomers();
    console.log("B result", JSON.stringify(list));
  });
});
