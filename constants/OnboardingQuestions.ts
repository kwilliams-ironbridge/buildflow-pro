export interface OnboardingOption {
  id: string;
  emoji: string;
  label: string;
}

export interface OnboardingQuestion {
  id: string;
  title: string;
  subtitle: string;
  options: OnboardingOption[];
}

/**
 * First-run questions.
 *
 * These replaced the starter-kit defaults ("Learn something new", "Have fun",
 * "Get healthier"), which had nothing to do with contracting and taught a new
 * user nothing about the app. Answers are not stored, so every subtitle here
 * does double duty: it explains what that part of BuildFlow actually is, so
 * the first run is the tour the app was missing.
 *
 * Keep this short. Three taps to the Home screen.
 */
export const onboardingQuestions: OnboardingQuestion[] = [
  {
    id: "trade",
    title: "What kind of work do you do?",
    subtitle: "BuildFlow keeps your customers, jobs, estimates, and invoices in one place.",
    options: [
      { id: "general", emoji: "🏗️", label: "General contracting" },
      { id: "remodel", emoji: "🔨", label: "Remodeling" },
      { id: "trade", emoji: "🔧", label: "A specialty trade" },
      { id: "handyman", emoji: "🧰", label: "Handyman work" },
      { id: "other", emoji: "📋", label: "Something else" },
    ],
  },
  {
    id: "crew",
    title: "How big is your crew?",
    subtitle: "Track hours on any job from the job screen, and attach before and after photos as you go.",
    options: [
      { id: "solo", emoji: "👤", label: "Just me" },
      { id: "small", emoji: "👥", label: "2 to 5 people" },
      { id: "medium", emoji: "👷", label: "6 to 15 people" },
      { id: "large", emoji: "🏢", label: "More than 15" },
    ],
  },
  {
    id: "priority",
    title: "What do you want to fix first?",
    subtitle: "Start on the Home tab. Add a customer, build an estimate, turn it into an invoice, then record the payment.",
    options: [
      { id: "quoting", emoji: "📝", label: "Getting estimates out faster" },
      { id: "paid", emoji: "💵", label: "Getting paid on time" },
      { id: "organized", emoji: "🗂️", label: "Keeping jobs organized" },
      { id: "visibility", emoji: "📊", label: "Knowing where the money is" },
    ],
  },
];
