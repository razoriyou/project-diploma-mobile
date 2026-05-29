// ─────────────────────────────────────────────────────────────────────────────
// types/index.ts — shared TypeScript interfaces & type aliases for the whole app
// ─────────────────────────────────────────────────────────────────────────────

/** Union of all valid expense category identifiers */
export type CategoryId =
  | 'food'
  | 'home'
  | 'util'
  | 'health'
  | 'kids'
  | 'pet'
  | 'garden'
  | 'other';

/** Union of all navigable screens within the expense tracker */
export type AppScreen = 'home' | 'add' | 'history' | 'detail' | 'budget' | 'stats';

// ── Domain entities ───────────────────────────────────────────────────────────

/** A single recorded household expense */
export interface Expense {
  id: number;
  cat: CategoryId;
  name: string;
  amount: number;
  date: string;   // ISO date: YYYY-MM-DD
  place: string;
  pay: string;
  note: string;
}

/** Display metadata for a spending category */
export interface Category {
  id: CategoryId;
  label: string;
  icon: string;   // Tabler icon name, e.g. 'ti-shopping-cart'
  color: string;  // CSS hex — used for icon/text colour
  bg: string;     // CSS hex — used for icon background
}

/** Monthly budget limit per category (in ₸) */
export type BudgetMap = Record<CategoryId, number>;

// ── LoginPage ─────────────────────────────────────────────────────────────────

/** Props accepted by the LoginPage component */
export interface LoginPageProps {
  /** Called when the user successfully authenticates */
  onLogin: () => void;
}

/** Internal state managed by the LoginPage class component */
export interface LoginPageState {
  loading: boolean;   // true while the fake auth delay is in progress
  error: string;      // non-empty string shown as an error Alert
}

// ── ExpenseTracker ────────────────────────────────────────────────────────────

/** Props accepted by the ExpenseTracker component */
export interface ExpenseTrackerProps {
  /** Called when the user presses "Выйти" */
  onLogout: () => void;
}

/** Complete state of the ExpenseTracker class component */
export interface ExpenseTrackerState {
  // Navigation
  currentScreen: AppScreen;
  navHistory: AppScreen[];

  // Data
  expenses: Expense[];
  nextId: number;

  // Add-form selections
  selectedCat: CategoryId;
  selectedPay: string;

  // Controlled inputs for the add-expense form
  formAmount: string;
  formName: string;
  formDate: string;
  formPlace: string;
  formNote: string;

  // Detail screen
  detailExpenseId: number | null;

  // History screen filter
  filterCat: CategoryId | null;
  filterVisible: boolean;
}
