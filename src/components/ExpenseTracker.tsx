// ─────────────────────────────────────────────────────────────────────────────
// components/ExpenseTracker.tsx
//
// The main application class component. It owns all runtime state (expenses,
// current screen, form values, navigation history, filters) and renders the
// appropriate screen based on this.state.currentScreen.
//
// Design source: public/household_expense_tracker.html (ported to React).
// Icons: Tabler Icons loaded via CDN in public/index.html.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import type {
  Category,
  CategoryId,
  Expense,
  ExpenseTrackerProps,
  ExpenseTrackerState,
  AppScreen,
  BudgetMap,
} from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Static data constants — defined once, never mutated
// ─────────────────────────────────────────────────────────────────────────────

/** All expense categories with their display metadata */
const CATS: Category[] = [
  { id: 'food',   label: 'Продукты', icon: 'ti-shopping-cart', color: '#1D9E75', bg: '#E1F5EE' },
  { id: 'home',   label: 'Дом',      icon: 'ti-home-2',        color: '#378ADD', bg: '#E6F1FB' },
  { id: 'util',   label: 'Комуналка',icon: 'ti-bolt',          color: '#BA7517', bg: '#FAEEDA' },
  { id: 'health', label: 'Здоровье', icon: 'ti-heart',         color: '#E24B4A', bg: '#FCEBEB' },
  { id: 'kids',   label: 'Дети',     icon: 'ti-mood-happy',    color: '#7F77DD', bg: '#EEEDFE' },
  { id: 'pet',    label: 'Питомцы',  icon: 'ti-paw',           color: '#D4537E', bg: '#FBEAF0' },
  { id: 'garden', label: 'Сад',      icon: 'ti-plant-2',       color: '#3B6D11', bg: '#EAF3DE' },
  { id: 'other',  label: 'Прочее',   icon: 'ti-dots',          color: '#5F5E5A', bg: '#F1EFE8' },
];

/** Available payment methods shown as chips in the add-expense form */
const PAY_METHODS: string[] = ['Наличные', 'Карта', 'Kaspi', 'Каспи Голд'];

/** Monthly budget limit per category in ₸ */
const BUDGETS: BudgetMap = {
  food: 25000, home: 15000, util: 12000,
  health: 8000, kids: 10000, pet: 5000, garden: 3000, other: 5000,
};

/** Global monthly budget cap used on the home screen summary */
const MONTH_BUDGET = 80000;

/** Seed data so the app looks populated on first load */
const INITIAL_EXPENSES: Expense[] = [
  { id: 1,  cat: 'food',   name: 'Продукты на неделю',      amount: 12500, date: '2025-05-23', place: 'Magnum',           pay: 'Карта',    note: '' },
  { id: 2,  cat: 'util',   name: 'Электричество',            amount: 8400,  date: '2025-05-22', place: 'Портал гос.услуг', pay: 'Kaspi',    note: '' },
  { id: 3,  cat: 'home',   name: 'Чистящие средства',        amount: 3200,  date: '2025-05-22', place: 'Fix Price',         pay: 'Наличные', note: 'Дополнительный запас' },
  { id: 4,  cat: 'health', name: 'Аптека',                   amount: 4750,  date: '2025-05-21', place: 'Europharma',        pay: 'Карта',    note: 'Витамины и жаропонижающее' },
  { id: 5,  cat: 'food',   name: 'Молоко, хлеб',             amount: 1850,  date: '2025-05-21', place: 'АПК',               pay: 'Наличные', note: '' },
  { id: 6,  cat: 'kids',   name: 'Школьные принадлежности',  amount: 6200,  date: '2025-05-20', place: 'Канцмаг',           pay: 'Карта',    note: '' },
  { id: 7,  cat: 'garden', name: 'Удобрения',                amount: 2100,  date: '2025-05-19', place: 'ОБИ',               pay: 'Карта',    note: '' },
  { id: 8,  cat: 'home',   name: 'Лампочки LED',             amount: 1800,  date: '2025-05-18', place: 'Технодом',          pay: 'Наличные', note: '' },
  { id: 9,  cat: 'food',   name: 'Мясо на базаре',           amount: 4500,  date: '2025-05-17', place: 'Центральный рынок', pay: 'Наличные', note: 'Баранина 2 кг' },
  { id: 10, cat: 'pet',    name: 'Корм для кошки',           amount: 2550,  date: '2025-05-16', place: 'Зоомагазин',        pay: 'Карта',    note: '' },
];

// ─────────────────────────────────────────────────────────────────────────────
// Pure utility functions — no side effects, easy to unit-test
// ─────────────────────────────────────────────────────────────────────────────

/** Find a Category by id; falls back to "Прочее" if not found */
const catById = (id: CategoryId): Category => CATS.find(c => c.id === id) ?? CATS[7];

/** Format a number as a Russian-locale currency string, e.g. "12 500 ₸" */
const fmt = (n: number): string => `${Math.round(n).toLocaleString('ru-RU')} ₸`;

/** Return today's date as an ISO string YYYY-MM-DD */
const todayISO = (): string => new Date().toISOString().split('T')[0];

// ─────────────────────────────────────────────────────────────────────────────
// ExpenseTracker — main class component
// ─────────────────────────────────────────────────────────────────────────────

class ExpenseTracker extends React.Component<ExpenseTrackerProps, ExpenseTrackerState> {
  // Ref to the scroll-area div so we can reset its scroll position
  // whenever the active screen changes (see componentDidUpdate).
  private scrollRef = React.createRef<HTMLDivElement>();

  // ── Constructor ─────────────────────────────────────────────────────────────
  constructor(props: ExpenseTrackerProps) {
    super(props);
    this.state = {
      currentScreen: 'home',
      navHistory:    ['home'],
      expenses:      [...INITIAL_EXPENSES],  // shallow-copy so seed data is immutable
      nextId:        11,
      selectedCat:   'food',
      selectedPay:   'Наличные',
      formAmount:    '',
      formName:      '',
      formDate:      todayISO(),
      formPlace:     '',
      formNote:      '',
      detailExpenseId: null,
      filterCat:       null,
      filterVisible:   false,
    };
  }

  // ── Lifecycle: componentDidMount ─────────────────────────────────────────────
  // Runs once after the component tree is inserted into the DOM.
  componentDidMount(): void {
    console.log('[ExpenseTracker] mounted — home screen ready');
  }

  // ── Lifecycle: componentDidUpdate ────────────────────────────────────────────
  // Runs after every state or props change.
  // We use it to scroll the content area back to the top whenever the user
  // navigates to a different screen — mirrors native mobile behaviour.
  componentDidUpdate(
    _prevProps: ExpenseTrackerProps,
    prevState: ExpenseTrackerState,
  ): void {
    if (prevState.currentScreen !== this.state.currentScreen) {
      // Smooth-scroll to top of the visible scroll container
      this.scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // ── Lifecycle: componentWillUnmount ──────────────────────────────────────────
  // Runs just before the component is torn down (e.g. when the user logs out).
  componentWillUnmount(): void {
    console.log('[ExpenseTracker] unmounted');
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Navigation helpers
  // ─────────────────────────────────────────────────────────────────────────────

  /** Navigate forward to a new screen and push it onto the history stack. */
  goTo = (screen: AppScreen): void => {
    this.setState(prev => {
      // Don't push the same screen twice in a row
      const shouldPush = prev.navHistory[prev.navHistory.length - 1] !== screen;
      return {
        currentScreen: screen,
        navHistory:    shouldPush ? [...prev.navHistory, screen] : prev.navHistory,
        // Collapse the filter panel when leaving the history screen
        filterVisible: screen === 'history' ? prev.filterVisible : false,
      };
    });

    // Reset the add-expense form whenever the user opens that screen
    if (screen === 'add') {
      this.setState({
        selectedCat: 'food',
        selectedPay: 'Наличные',
        formAmount:  '',
        formName:    '',
        formDate:    todayISO(),
        formPlace:   '',
        formNote:    '',
      });
    }
  };

  /** Navigate back to the previous screen in history, like the OS back button. */
  goBack = (): void => {
    this.setState(prev => {
      const history = [...prev.navHistory];
      history.pop();  // remove current screen
      const prevScreen = (history[history.length - 1] as AppScreen) || 'home';
      return { navHistory: history, currentScreen: prevScreen };
    });
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Expense CRUD operations
  // ─────────────────────────────────────────────────────────────────────────────

  /** Open the detail screen for a specific expense id. */
  showDetail = (id: number): void => {
    this.setState(prev => ({
      detailExpenseId: id,
      currentScreen:   'detail',
      navHistory:      [...prev.navHistory, 'detail'],
    }));
  };

  /** Delete the currently viewed expense, then go back. */
  deleteCurrentExpense = (): void => {
    const { detailExpenseId } = this.state;
    if (detailExpenseId === null) return;

    this.setState(
      prev => ({
        expenses:        prev.expenses.filter(e => e.id !== detailExpenseId),
        detailExpenseId: null,
      }),
      // The setState callback runs after the state update is applied —
      // safe place to trigger navigation so we don't read stale state.
      () => this.goBack(),
    );
  };

  /** Validate the add form and prepend the new expense to the list. */
  submitExpense = (): void => {
    const {
      formAmount, formName, formDate, formPlace, formNote,
      selectedCat, selectedPay, nextId,
    } = this.state;

    const amount = parseFloat(formAmount);
    if (!amount || amount <= 0) { alert('Введите корректную сумму'); return; }
    if (!formName.trim())       { alert('Введите название расхода'); return; }

    const newExpense: Expense = {
      id:     nextId,
      cat:    selectedCat,
      name:   formName.trim(),
      amount,
      date:   formDate,
      place:  formPlace.trim(),
      pay:    selectedPay,
      note:   formNote.trim(),
    };

    this.setState(
      prev => ({
        expenses: [newExpense, ...prev.expenses],  // newest first
        nextId:   prev.nextId + 1,
      }),
      () => this.goTo('home'),  // navigate home after saving
    );
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Form input handlers
  // ─────────────────────────────────────────────────────────────────────────────

  selectCat = (id: CategoryId): void => {
    this.setState({ selectedCat: id });
  };

  selectPay = (pay: string): void => {
    this.setState({ selectedPay: pay });
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // History filter helpers
  // ─────────────────────────────────────────────────────────────────────────────

  toggleFilter = (): void => {
    this.setState(prev => ({ filterVisible: !prev.filterVisible }));
  };

  setFilter = (cat: CategoryId | null): void => {
    this.setState({ filterCat: cat });
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Computed values (derived from state, called in render)
  // ─────────────────────────────────────────────────────────────────────────────

  /** Sum of all recorded expenses. */
  totalMonth = (): number =>
    this.state.expenses.reduce((sum, e) => sum + e.amount, 0);

  /** Sum of expenses recorded today. */
  todayTotal = (): number => {
    const today = todayISO();
    return this.state.expenses
      .filter(e => e.date === today)
      .reduce((sum, e) => sum + e.amount, 0);
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Shared sub-render helpers — each returns a JSX fragment
  // ─────────────────────────────────────────────────────────────────────────────

  /** iOS-style status bar (time + signal icons) */
  renderStatusBar = (): React.ReactElement => (
    <div className="status-bar">
      <span style={{ fontWeight: 500 }}>9:41</span>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <i className="ti ti-wifi"      style={{ fontSize: 14 }} aria-hidden="true" />
        <i className="ti ti-battery-2" style={{ fontSize: 14 }} aria-hidden="true" />
      </div>
    </div>
  );

  /** Four-tab bottom navigation bar; `active` tab is highlighted green. */
  renderNavBar = (active: AppScreen): React.ReactElement => {
    // Tab definitions — id must match an AppScreen value
    const tabs = [
      { id: 'home'    as AppScreen, icon: 'ti-home',      label: 'Главная'    },
      { id: 'history' as AppScreen, icon: 'ti-list',      label: 'История'    },
      { id: 'budget'  as AppScreen, icon: 'ti-target',    label: 'Бюджет'     },
      { id: 'stats'   as AppScreen, icon: 'ti-chart-bar', label: 'Статистика' },
    ];
    return (
      <div className="nav-bar">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`nav-btn${active === tab.id ? ' active' : ''}`}
            onClick={() => this.goTo(tab.id)}
            aria-current={active === tab.id ? 'page' : undefined}
          >
            <i className={`ti ${tab.icon}`} aria-hidden="true" />
            {tab.label}
          </button>
        ))}
      </div>
    );
  };

  /** A single expense row used in both the home preview and the history list. */
  renderExpenseItem = (e: Expense): React.ReactElement => {
    const cat = catById(e.cat);
    // Date slice converts "2025-05-23" → "05.23"
    const dateLabel = e.date.slice(5).replace('-', '.');
    return (
      <div
        key={e.id}
        className="expense-item"
        onClick={() => this.showDetail(e.id)}
        role="button"
        tabIndex={0}
        onKeyDown={ev => ev.key === 'Enter' && this.showDetail(e.id)}
        aria-label={`${e.name}, ${fmt(e.amount)}`}
      >
        <div className="cat-icon" style={{ background: cat.bg, color: cat.color }}>
          <i className={`ti ${cat.icon}`} aria-hidden="true" />
        </div>
        <div className="expense-info">
          <div className="expense-name">{e.name}</div>
          <div className="expense-meta">{cat.label} · {dateLabel}</div>
        </div>
        <div className="expense-amount">-{fmt(e.amount)}</div>
      </div>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Screen render methods — one per AppScreen value
  // ─────────────────────────────────────────────────────────────────────────────

  /** Home screen: monthly summary card + last 5 expenses. */
  renderHomeScreen = (): React.ReactElement => {
    const { expenses } = this.state;
    const total   = this.totalMonth();
    const today   = this.todayTotal();
    const left    = Math.max(0, MONTH_BUDGET - total);
    // Show only the 5 most-recent expenses in the preview list
    const preview = [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

    return (
      <>
        {this.renderStatusBar()}
        <div className="scroll-area" ref={this.scrollRef}>
          {/* Greeting row with chart shortcut */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 13, color: 'var(--txt2)' }}>Добрый день 👋</div>
              <div style={{ fontSize: 18, fontWeight: 500, color: 'var(--txt)' }}>Учёт расходов</div>
            </div>
            <button
              className="header-action"
              onClick={() => this.goTo('stats')}
              aria-label="Перейти к статистике"
            >
              <i className="ti ti-chart-pie" aria-hidden="true" />
            </button>
          </div>

          {/* ── Summary card ── */}
          <div className="summary-card">
            <div className="summary-label">Расходы за май</div>
            <div className="summary-amount">{fmt(total)}</div>
            <div className="summary-sub">из {fmt(MONTH_BUDGET)} бюджета</div>
            <div className="summary-row">
              <div className="summary-mini">
                <div className="lbl">Сегодня</div>
                <div className="val">{fmt(today)}</div>
              </div>
              <div className="summary-mini">
                <div className="lbl">Осталось</div>
                <div className="val">{fmt(left)}</div>
              </div>
              <div className="summary-mini">
                <div className="lbl">Записей</div>
                <div className="val">{expenses.length}</div>
              </div>
            </div>
          </div>

          {/* ── Recent expenses ── */}
          <div className="section-title">Последние расходы</div>
          {preview.length === 0
            ? (
              <div className="empty-state">
                <i className="ti ti-receipt-off" aria-hidden="true" />
                <p>Пока нет расходов</p>
              </div>
            )
            : preview.map(e => this.renderExpenseItem(e))
          }
        </div>

        {/* Floating action button — shortcut to add-expense */}
        <button
          className="fab"
          onClick={() => this.goTo('add')}
          aria-label="Добавить расход"
        >
          <i className="ti ti-plus" aria-hidden="true" />
        </button>

        {this.renderNavBar('home')}
      </>
    );
  };

  /** Add-expense screen: controlled form fields + category/pay pickers. */
  renderAddScreen = (): React.ReactElement => {
    const {
      selectedCat, selectedPay,
      formAmount, formName, formDate, formPlace, formNote,
    } = this.state;

    return (
      <>
        {this.renderStatusBar()}
        <div className="header">
          <button className="header-back" onClick={this.goBack} aria-label="Назад">
            <i className="ti ti-arrow-left" aria-hidden="true" />
          </button>
          <span className="header-title">Новый расход</span>
        </div>

        <div className="scroll-area">
          {/* Amount field — large for easy thumb input */}
          <div className="form-group">
            <div className="form-label">Сумма (₸)</div>
            <input
              className="amount-input-big"
              type="number"
              placeholder="0"
              inputMode="decimal"
              value={formAmount}
              onChange={e => this.setState({ formAmount: e.target.value })}
              aria-label="Сумма расхода"
            />
          </div>

          {/* Category grid — 4-column tile picker */}
          <div className="form-group">
            <div className="form-label">Категория</div>
            <div className="cat-grid">
              {CATS.map(c => (
                <button
                  key={c.id}
                  className={`cat-btn${selectedCat === c.id ? ' selected' : ''}`}
                  onClick={() => this.selectCat(c.id)}
                  aria-pressed={selectedCat === c.id}
                  aria-label={c.label}
                >
                  <i className={`ti ${c.icon}`} style={{ color: c.color, fontSize: 20 }} aria-hidden="true" />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Expense name */}
          <div className="form-group">
            <div className="form-label">Название</div>
            <input
              className="form-input"
              type="text"
              placeholder="Например: Молоко, хлеб"
              value={formName}
              onChange={e => this.setState({ formName: e.target.value })}
            />
          </div>

          {/* Date */}
          <div className="form-group">
            <div className="form-label">Дата</div>
            <input
              className="form-input"
              type="date"
              value={formDate}
              onChange={e => this.setState({ formDate: e.target.value })}
            />
          </div>

          {/* Place / store */}
          <div className="form-group">
            <div className="form-label">Магазин / место</div>
            <input
              className="form-input"
              type="text"
              placeholder="Магазин, рынок…"
              value={formPlace}
              onChange={e => this.setState({ formPlace: e.target.value })}
            />
          </div>

          {/* Payment method chip row */}
          <div className="form-group">
            <div className="form-label">Метод оплаты</div>
            <div className="chip-row">
              {PAY_METHODS.map(p => (
                <div
                  key={p}
                  className={`chip${selectedPay === p ? ' sel' : ''}`}
                  onClick={() => this.selectPay(p)}
                  role="radio"
                  aria-checked={selectedPay === p}
                >
                  {p}
                </div>
              ))}
            </div>
          </div>

          {/* Optional note */}
          <div className="form-group">
            <div className="form-label">Комментарий</div>
            <input
              className="form-input"
              type="text"
              placeholder="Дополнительная заметка"
              value={formNote}
              onChange={e => this.setState({ formNote: e.target.value })}
            />
          </div>

          <button className="submit-btn" onClick={this.submitExpense}>
            <i className="ti ti-check" style={{ marginRight: 6 }} aria-hidden="true" />
            Сохранить расход
          </button>
        </div>
      </>
    );
  };

  /** History screen: all expenses grouped by date, with category filter. */
  renderHistoryScreen = (): React.ReactElement => {
    const { expenses, filterCat, filterVisible } = this.state;

    // Apply category filter, then sort newest-first
    const filtered = filterCat
      ? expenses.filter(e => e.cat === filterCat)
      : expenses;
    const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date));

    // Group by date into [{date, items[]}] — preserves the sort order
    const groups: { date: string; items: Expense[] }[] = [];
    for (const e of sorted) {
      const last = groups[groups.length - 1];
      if (last && last.date === e.date) {
        last.items.push(e);
      } else {
        groups.push({ date: e.date, items: [e] });
      }
    }

    return (
      <>
        {this.renderStatusBar()}
        <div className="header">
          <button className="header-back" onClick={() => this.goTo('home')} aria-label="Главная">
            <i className="ti ti-arrow-left" aria-hidden="true" />
          </button>
          <span className="header-title">История</span>
          <button
            className="header-action"
            onClick={this.toggleFilter}
            aria-label="Фильтр по категории"
            aria-expanded={filterVisible}
          >
            <i className="ti ti-filter" aria-hidden="true" />
          </button>
        </div>

        {/* Collapsible filter panel */}
        {filterVisible && (
          <div style={{
            padding: '12px 16px',
            background: 'var(--bg)',
            borderBottom: '0.5px solid var(--border)',
          }}>
            <div className="chip-row">
              {/* "All" chip resets the filter */}
              <div
                className={`chip${!filterCat ? ' sel' : ''}`}
                onClick={() => this.setFilter(null)}
                role="radio"
                aria-checked={!filterCat}
              >
                Все
              </div>
              {CATS.map(c => (
                <div
                  key={c.id}
                  className={`chip${filterCat === c.id ? ' sel' : ''}`}
                  onClick={() => this.setFilter(c.id)}
                  role="radio"
                  aria-checked={filterCat === c.id}
                >
                  {c.label}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="scroll-area">
          {groups.length === 0 ? (
            <div className="empty-state">
              <i className="ti ti-receipt-off" aria-hidden="true" />
              <p>Нет расходов</p>
            </div>
          ) : (
            groups.map((group, gi) => {
              // Parse date and format for display, e.g. "23 мая"
              const d     = new Date(group.date);
              const label = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
              return (
                <div key={group.date}>
                  <div
                    className="section-title"
                    style={{ marginTop: gi > 0 ? 16 : 0, marginBottom: 8 }}
                  >
                    {label}
                  </div>
                  {group.items.map(e => this.renderExpenseItem(e))}
                </div>
              );
            })
          )}
        </div>

        {this.renderNavBar('history')}
      </>
    );
  };

  /** Detail screen: full info for one expense with a delete action. */
  renderDetailScreen = (): React.ReactElement => {
    const { detailExpenseId, expenses } = this.state;
    const e = expenses.find(x => x.id === detailExpenseId);

    // Guard: if the expense was deleted but the screen is still showing
    if (!e) {
      return (
        <>
          {this.renderStatusBar()}
          <div className="header">
            <button className="header-back" onClick={this.goBack} aria-label="Назад">
              <i className="ti ti-arrow-left" aria-hidden="true" />
            </button>
            <span className="header-title">Детали</span>
          </div>
          <div className="empty-state" style={{ marginTop: 40 }}>
            <i className="ti ti-receipt-off" aria-hidden="true" />
            <p>Запись не найдена</p>
          </div>
        </>
      );
    }

    const cat = catById(e.cat);

    return (
      <>
        {this.renderStatusBar()}
        <div className="header">
          <button className="header-back" onClick={this.goBack} aria-label="Назад">
            <i className="ti ti-arrow-left" aria-hidden="true" />
          </button>
          <span className="header-title">Детали</span>
          {/* Delete button — styled in danger colours */}
          <button
            className="header-action"
            onClick={this.deleteCurrentExpense}
            aria-label="Удалить расход"
            style={{ background: 'var(--cdangerl)', color: 'var(--cdanger)' }}
          >
            <i className="ti ti-trash" aria-hidden="true" />
          </button>
        </div>

        <div className="scroll-area">
          {/* Hero area with category icon and amount */}
          <div style={{
            textAlign: 'center',
            padding: '24px 16px',
            borderBottom: '0.5px solid var(--border)',
          }}>
            <div
              className="cat-icon"
              style={{
                width: 56, height: 56, borderRadius: 14, fontSize: 26,
                background: cat.bg, color: cat.color,
                margin: '0 auto 12px',
              }}
            >
              <i className={`ti ${cat.icon}`} aria-hidden="true" />
            </div>
            <div style={{ fontSize: 14, color: 'var(--txt2)', marginBottom: 4 }}>{cat.label}</div>
            <div className="detail-amount">-{fmt(e.amount)}</div>
            <div className="detail-meta">{e.name}</div>
          </div>

          {/* Detail rows */}
          <div style={{ padding: '0 16px' }}>
            <div className="detail-row">
              <span className="detail-key">Дата</span>
              <span>{e.date}</span>
            </div>
            <div className="detail-row">
              <span className="detail-key">Место</span>
              <span>{e.place || '—'}</span>
            </div>
            <div className="detail-row">
              <span className="detail-key">Оплата</span>
              <span
                className="tag"
                style={{ background: 'var(--cbluel)', color: 'var(--cblue)' }}
              >
                {e.pay || 'Наличные'}
              </span>
            </div>
            {e.note && (
              <div className="detail-row">
                <span className="detail-key">Заметка</span>
                <span style={{ color: 'var(--txt2)' }}>{e.note}</span>
              </div>
            )}
          </div>
        </div>
      </>
    );
  };

  /** Budget screen: overall progress bar + per-category breakdown. */
  renderBudgetScreen = (): React.ReactElement => {
    const { expenses } = this.state;

    // Aggregate spending per category
    const spent: Record<string, number> = {};
    CATS.forEach(c => { spent[c.id] = 0; });
    expenses.forEach(e => { spent[e.cat] = (spent[e.cat] || 0) + e.amount; });

    const totalBudget = Object.values(BUDGETS).reduce((a, b) => a + b, 0);
    const totalSpent  = Object.values(spent).reduce((a, b) => a + b, 0);
    const pct         = Math.min(100, Math.round((totalSpent / totalBudget) * 100));
    // Colour the bar red above 85 %, amber above 65 %, green otherwise
    const barColor    = pct > 85 ? 'var(--cdanger)' : pct > 65 ? 'var(--camber)' : 'var(--c1)';

    return (
      <>
        {this.renderStatusBar()}
        <div className="header">
          <button className="header-back" onClick={() => this.goTo('home')} aria-label="Главная">
            <i className="ti ti-arrow-left" aria-hidden="true" />
          </button>
          <span className="header-title">Бюджет</span>
        </div>

        <div className="scroll-area">
          {/* Overall summary card */}
          <div className="stats-card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--txt)' }}>Общий бюджет</span>
              <span style={{ fontSize: 12, color: 'var(--txt2)' }}>
                {fmt(totalSpent)} / {fmt(totalBudget)}
              </span>
            </div>
            <div className="progress-bar" style={{ marginTop: 10 }}>
              <div className="progress-fill" style={{ width: `${pct}%`, background: barColor }} />
            </div>
            <div style={{ fontSize: 12, color: 'var(--txt2)', marginTop: 6 }}>
              Использовано {pct}% · осталось {fmt(totalBudget - totalSpent)}
            </div>
          </div>

          <div className="section-title">По категориям</div>

          {CATS.map(cat => {
            const budget = BUDGETS[cat.id];
            const s      = spent[cat.id] || 0;
            const p      = Math.min(100, Math.round((s / budget) * 100));
            const bc     = p > 85 ? 'var(--cdanger)' : p > 65 ? 'var(--camber)' : cat.color;
            return (
              <div key={cat.id} className="budget-item">
                <div className="budget-header">
                  <div
                    className="cat-icon"
                    style={{ width: 36, height: 36, borderRadius: 8, fontSize: 16, background: cat.bg, color: cat.color }}
                  >
                    <i className={`ti ${cat.icon}`} aria-hidden="true" />
                  </div>
                  <div className="budget-info">
                    <div className="budget-name">{cat.label}</div>
                    <div className="budget-vals">{fmt(s)} из {fmt(budget)}</div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: bc }}>{p}%</div>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${p}%`, background: bc }} />
                </div>
              </div>
            );
          })}
        </div>

        {this.renderNavBar('budget')}
      </>
    );
  };

  /** Stats screen: monthly bar chart, day-of-week chart, and category pie. */
  renderStatsScreen = (): React.ReactElement => {
    const { expenses } = this.state;

    // Aggregate data for all three charts
    const byMonth: Record<string, number> = {};
    const byDow: number[]                 = [0, 0, 0, 0, 0, 0, 0];
    const byCat: Record<string, number>   = {};
    CATS.forEach(c => { byCat[c.id] = 0; });

    expenses.forEach(e => {
      const m = e.date.slice(0, 7);
      byMonth[m] = (byMonth[m] || 0) + e.amount;
      byDow[new Date(e.date).getDay()] += e.amount;
      byCat[e.cat] = (byCat[e.cat] || 0) + e.amount;
    });

    // Only show the last 6 months in the bar chart
    const months  = Object.keys(byMonth).sort().slice(-6);
    const maxM    = Math.max(...months.map(m => byMonth[m]), 1);
    const dowNames = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    const maxD    = Math.max(...byDow, 1);
    const total   = Object.values(byCat).reduce((a, b) => a + b, 0) || 1;
    // Pie chart shows only the top 5 categories by spend
    const topCats = [...CATS].sort((a, b) => byCat[b.id] - byCat[a.id]).slice(0, 5);

    return (
      <>
        {this.renderStatusBar()}
        <div className="header">
          <button className="header-back" onClick={() => this.goTo('home')} aria-label="Главная">
            <i className="ti ti-arrow-left" aria-hidden="true" />
          </button>
          <span className="header-title">Статистика</span>
        </div>

        <div className="scroll-area">
          {/* Monthly bar chart */}
          <div className="stats-card">
            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4, color: 'var(--txt)' }}>
              Расходы по месяцам
            </div>
            <div style={{ fontSize: 12, color: 'var(--txt2)' }}>Последние 6 месяцев</div>
            <div className="chart-bars">
              {months.map(m => {
                const hpx = Math.round((byMonth[m] / maxM) * 72);
                return (
                  <div key={m} className="bar-wrap">
                    <div className="bar" style={{ height: hpx, background: 'var(--c1)', opacity: 0.85 }} />
                    <div className="bar-lbl">{m.slice(5)}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Day-of-week bar chart */}
          <div className="stats-card">
            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4, color: 'var(--txt)' }}>
              По дням недели
            </div>
            <div style={{ fontSize: 12, color: 'var(--txt2)' }}>Когда тратите больше</div>
            <div className="chart-bars">
              {byDow.map((v, i) => {
                const hpx = Math.round((v / maxD) * 72);
                return (
                  <div key={i} className="bar-wrap">
                    <div className="bar" style={{ height: hpx || 4, background: '#378ADD', opacity: 0.8 }} />
                    <div className="bar-lbl">{dowNames[i]}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Category pie chart */}
          <div className="stats-card">
            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 2, color: 'var(--txt)' }}>
              По категориям
            </div>
            <div className="pie-wrap">
              {/* SVG pie rendered via a dedicated method below */}
              {this.renderPieChart(topCats, byCat)}
              <div className="legend">
                {topCats.map(c => {
                  const pct = Math.round((byCat[c.id] / total) * 100);
                  return (
                    <div key={c.id} className="legend-item">
                      <div className="legend-dot" style={{ background: c.color }} />
                      <span className="legend-name">{c.label}</span>
                      <span className="legend-pct">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {this.renderNavBar('stats')}
      </>
    );
  };

  /**
   * Builds an SVG donut-pie chart as React elements.
   * Each slice is a <path> whose arc is calculated from the
   * proportion of that category's spend relative to the total.
   */
  renderPieChart = (cats: Category[], byCat: Record<string, number>): React.ReactElement => {
    const total = cats.reduce((s, c) => s + byCat[c.id], 0) || 1;
    const R = 50;       // outer radius
    const cx = 56;      // centre x
    const cy = 56;      // centre y
    let angle = -Math.PI / 2;  // start at 12 o'clock

    const paths = cats.map(c => {
      const slice = (byCat[c.id] / total) * 2 * Math.PI;
      if (slice < 0.01) return null;  // skip negligibly small slices

      // Calculate start and end points on the circle
      const x1 = cx + R * Math.cos(angle);
      const y1 = cy + R * Math.sin(angle);
      const x2 = cx + R * Math.cos(angle + slice);
      const y2 = cy + R * Math.sin(angle + slice);
      const large = slice > Math.PI ? 1 : 0;  // large-arc-flag for SVG arc

      angle += slice;  // advance angle for the next slice

      return (
        <path
          key={c.id}
          d={`M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${R},${R} 0 ${large},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`}
          fill={c.color}
          stroke="var(--bg)"
          strokeWidth={2}
        />
      );
    });

    return (
      <svg
        className="pie-chart"
        width={112}
        height={112}
        viewBox="0 0 112 112"
        aria-hidden="true"
      >
        {/* Background circle */}
        <circle cx={56} cy={56} r={50} fill="var(--bg3)" />
        {/* Slices */}
        {paths}
        {/* Centre hole — creates the donut effect */}
        <circle cx={56} cy={56} r={22} fill="var(--bg)" />
      </svg>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // render — delegates to the correct screen render method
  // ─────────────────────────────────────────────────────────────────────────────

  render(): React.ReactNode {
    const { currentScreen } = this.state;

    // Map currentScreen → the matching render method
    const screenMap: Record<AppScreen, () => React.ReactElement> = {
      home:    this.renderHomeScreen,
      add:     this.renderAddScreen,
      history: this.renderHistoryScreen,
      detail:  this.renderDetailScreen,
      budget:  this.renderBudgetScreen,
      stats:   this.renderStatsScreen,
    };
    const renderScreen = screenMap[currentScreen] ?? this.renderHomeScreen;

    return (
      // Outer frame centres the 375-wide phone shell on wide screens
      <div className="app-frame">
        {/* Logout link — floats above the phone shell on desktop */}
        <button
          onClick={this.props.onLogout}
          style={{
            position: 'fixed',
            top: 16,
            right: 20,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 13,
            color: 'var(--txt3)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
          aria-label="Выйти из системы"
        >
          <i className="ti ti-logout" style={{ fontSize: 16 }} aria-hidden="true" />
          Выйти
        </button>

        {/* The mobile shell that contains all screens */}
        <div className="app">
          {renderScreen()}
        </div>
      </div>
    );
  }
}

export default ExpenseTracker;
