import { CollectionHeader } from "./CollectionHeader";
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight,
  ArrowDownLeft,
  ArrowUp, 
  ArrowDown, 
  Eye, 
  EyeOff, 
  Plus, 
  ChevronDown, 
  PiggyBank, 
  TrendingDown, 
  Coins, 
  PieChart as PieChartIcon, 
  Info, 
  CheckCircle2, 
  AlertCircle, 
  Calendar, 
  DollarSign, 
  Github, 
  FileCode, 
  Copy, 
  Download, 
  Upload,
  Check, 
  X, 
  Sparkles, 
  Search, 
  SlidersHorizontal, 
  Wallet, 
  Edit2, 
  Trash2,
  RotateCcw,
  ShieldCheck,
  Flame,
  Zap,
  Clock,
  Compass,
  BarChart3,
  Layers,
  Receipt,
  ShoppingBag,
  Scale,
  CreditCard,
  Bell,
  CheckSquare,
  Square,
  CalendarRange,
  RefreshCw
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip 
} from 'recharts';
import initialWealthData from '../../data/wealth.json';

// Month names cycle for rolling calendar calculation
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Types for Wealth Section
type WealthTab = 'Overview' | 'Expenses' | 'Income' | 'Investments' | 'Budgets' | 'Goals' | 'Subscriptions';

const STORAGE_KEY = 'lifeos_wealth_master';

// Enforces a strict 6-month rolling window on all wealth telemetry.
// As Month 7 starts, Month 1 is dropped and not fetched in the single JSON file.
export function enforceSixMonthWindow(wealthData: any) {
  if (!wealthData) return wealthData;
  const cloned = JSON.parse(JSON.stringify(wealthData));

  // 1. Enforce incomeVsExpenses to strictly the latest 6 months
  if (Array.isArray(cloned.incomeVsExpenses)) {
    if (cloned.incomeVsExpenses.length > 6) {
      cloned.incomeVsExpenses = cloned.incomeVsExpenses.slice(-6);
    }
  } else {
    cloned.incomeVsExpenses = (initialWealthData.incomeVsExpenses || []).slice(-6);
  }

  // 2. Enforce overview.netWorthHistory to strictly the latest 6 months
  if (cloned.overview && Array.isArray(cloned.overview.netWorthHistory)) {
    if (cloned.overview.netWorthHistory.length > 6) {
      cloned.overview.netWorthHistory = cloned.overview.netWorthHistory.slice(-6);
    }
  }

  // 3. Extract active 6 months
  const activeMonths: string[] = (cloned.incomeVsExpenses || []).map((m: any) => m.month);
  const startMonth = activeMonths[0] || 'Apr';
  const endMonth = activeMonths[activeMonths.length - 1] || 'Sep';

  // 4. Update activeWindow metadata in the single JSON
  cloned.activeWindow = {
    startMonth,
    endMonth,
    totalMonths: activeMonths.length,
    maxRetentionMonths: 6,
    activeMonths,
    description: "Strict 6-month rolling window. When Month 7 begins, Month 1 is dropped and will not be fetched."
  };

  // 5. Exclude transactions belonging to any month older than the active 6-month window
  if (Array.isArray(cloned.recentTransactions) && activeMonths.length > 0) {
    cloned.recentTransactions = cloned.recentTransactions.filter((tx: any) => {
      if (!tx.date) return true;
      const foundMonth = MONTH_NAMES.find(m => tx.date.includes(m));
      if (foundMonth && !activeMonths.includes(foundMonth)) {
        return false; // Month 1 / older month transaction pruned
      }
      return true;
    });
  }

  return cloned;
}

export function Wealth() {
  // Master Wealth State with persistence and defensive 6-month rolling window sanitization
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.overview) {
          // Repair expenseBreakdown if corrupted into an array
          if (Array.isArray(parsed.expenseBreakdown)) {
            const categories = parsed.expenseBreakdown;
            const total = categories.reduce((sum: number, c: any) => sum + (c.amount || 0), 0);
            parsed.expenseBreakdown = {
              total: total || parsed.overview.monthlyExpenses || 0,
              period: 'This Month',
              categories: categories
            };
          } else if (!parsed.expenseBreakdown || !parsed.expenseBreakdown.categories) {
            parsed.expenseBreakdown = initialWealthData.expenseBreakdown;
          }
          if (!parsed.recentTransactions || !Array.isArray(parsed.recentTransactions)) {
            parsed.recentTransactions = initialWealthData.recentTransactions || [];
          }
          if (!parsed.budgets || !Array.isArray(parsed.budgets)) {
            parsed.budgets = initialWealthData.budgets;
          }
          if (!parsed.financialGoals || !Array.isArray(parsed.financialGoals)) {
            parsed.financialGoals = initialWealthData.financialGoals;
          }
          if (!parsed.incomeVsExpenses || !Array.isArray(parsed.incomeVsExpenses)) {
            parsed.incomeVsExpenses = initialWealthData.incomeVsExpenses;
          }

          // If cached data matches the old pre-reset mock template (netWorth: 124500), automatically reinitialize to clean blank state
          if (parsed.overview?.netWorth === 124500 && parsed.overview?.monthlyIncome === 25000) {
            const freshBlank = enforceSixMonthWindow(initialWealthData);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(freshBlank, null, 2));
            return freshBlank;
          }

          return enforceSixMonthWindow(parsed);
        }
      }
    } catch (e) {
      console.error('Error loading wealth data from storage:', e);
    }
    return enforceSixMonthWindow(initialWealthData);
  });

  const [activeTab, setActiveTab] = useState<WealthTab>('Overview');
  const [showNetWorth, setShowNetWorth] = useState(true);
  const [expensePeriod, setExpensePeriod] = useState<'This Month' | 'Last Month' | 'This Year'>('This Month');
  const [chartRange, setChartRange] = useState<'6 Months' | '12 Months'>('6 Months');

  // Upcoming Bills & Subscriptions state
  const [paidBills, setPaidBills] = useState<Record<string, boolean>>({});
  const [billsFilter, setBillsFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [subCycle, setSubCycle] = useState<'month' | 'year'>('month');
  const [isAddBillModalOpen, setIsAddBillModalOpen] = useState(false);
  const [newBillTitle, setNewBillTitle] = useState('');
  const [newBillAmount, setNewBillAmount] = useState('');
  const [newBillDay, setNewBillDay] = useState('');
  const [newBillMonth, setNewBillMonth] = useState('Sep');
  const [newBillDaysLeft, setNewBillDaysLeft] = useState('');
  const [newBillType, setNewBillType] = useState<'bill' | 'subscription'>('bill');

  // Transaction search and filter state
  const [txFilter, setTxFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [txSearch, setTxSearch] = useState('');

  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Edit Metric Modal State
  const [editingMetric, setEditingMetric] = useState<{
    type: 'netWorth' | 'monthlyIncome' | 'monthlyExpenses' | 'savings';
    label: string;
    value: number;
  } | null>(null);
  const [editMetricInput, setEditMetricInput] = useState('');

  // Add Transaction Modal State
  const [isAddTxModalOpen, setIsAddTxModalOpen] = useState(false);
  const [newTxTitle, setNewTxTitle] = useState('');
  const [newTxAmount, setNewTxAmount] = useState('');
  const [newTxType, setNewTxType] = useState<'income' | 'expense'>('expense');
  const [newTxCategory, setNewTxCategory] = useState('Food');
  const [newTxDate, setNewTxDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Notification state for 6-month rolling window actions
  const [rollNotice, setRollNotice] = useState<string | null>(null);

  // Update & persist strictly adhering to the 6-month rolling window
  const updateData = (newData: any) => {
    const sanitized = enforceSixMonthWindow(newData);
    setData(sanitized);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized, null, 2));
    } catch (e) {
      console.error('Failed to persist wealth data:', e);
    }
  };

  // Explicitly generate the 6-month JSON through the app
  const handleGenerateSixMonthJson = () => {
    const sanitized = enforceSixMonthWindow(data);
    updateData(sanitized);
    navigator.clipboard.writeText(JSON.stringify(sanitized, null, 2)).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    });
    const startM = sanitized.activeWindow?.startMonth || 'Apr';
    const endM = sanitized.activeWindow?.endMonth || 'Sep';
    setRollNotice(`6-Month Rolling JSON Generated (${startM} – ${endM})! Single file stores exactly 6 months. Oldest months pruned.`);
    setTimeout(() => setRollNotice(null), 5000);
  };

  // Advance / start 7th month: Month 1 is dropped and not fetched!
  const handleAdvanceMonth = () => {
    const curMonths = (data.incomeVsExpenses || []).map((m: any) => m.month);
    const lastMonth = curMonths[curMonths.length - 1] || 'Sep';
    const firstMonth = curMonths[0] || 'Apr';
    const lastIdx = MONTH_NAMES.indexOf(lastMonth);
    const nextMonth = MONTH_NAMES[(lastIdx + 1) % 12];

    const currentIncome = Number(data.overview?.monthlyIncome) || 25000;
    const currentExpenses = Number(data.overview?.monthlyExpenses) || 14200;
    const currentNetWorth = Number(data.overview?.netWorth) || 124500;
    const projectedNetWorth = currentNetWorth + (currentIncome - currentExpenses);

    // Create 7th month entry
    const newIncomeVsExpenses = [
      ...(data.incomeVsExpenses || []),
      { month: nextMonth, income: currentIncome, expenses: currentExpenses }
    ];

    const newNetWorthHistory = [
      ...((data.overview?.netWorthHistory) || []),
      { month: nextMonth, value: projectedNetWorth }
    ];

    const rawNewData = {
      ...data,
      overview: {
        ...data.overview,
        netWorth: projectedNetWorth,
        netWorthHistory: newNetWorthHistory
      },
      incomeVsExpenses: newIncomeVsExpenses
    };

    // As Month 7 starts, Month 1 is dropped and not fetched!
    const sanitized = enforceSixMonthWindow(rawNewData);
    updateData(sanitized);

    const msg = `Month 7 (${nextMonth}) started! Month 1 (${firstMonth}) was pruned and not fetched. Single JSON file now strictly contains 6 months (${sanitized.activeWindow.startMonth} - ${sanitized.activeWindow.endMonth}).`;
    setRollNotice(msg);
    setTimeout(() => setRollNotice(null), 6000);
  };

  // Handler for saving edited metric
  const handleSaveMetric = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMetric) return;
    const num = parseFloat(editMetricInput);
    if (isNaN(num)) return;

    const updatedOverview = { ...data.overview };

    if (editingMetric.type === 'netWorth') {
      updatedOverview.netWorth = num;
      if (updatedOverview.netWorthHistory && updatedOverview.netWorthHistory.length > 0) {
        const lastIdx = updatedOverview.netWorthHistory.length - 1;
        const newHist = [...updatedOverview.netWorthHistory];
        newHist[lastIdx] = { ...newHist[lastIdx], value: num };
        updatedOverview.netWorthHistory = newHist;
      }
    } else if (editingMetric.type === 'monthlyIncome') {
      updatedOverview.monthlyIncome = num;
      // Auto-recalculate savings & savings rate
      updatedOverview.savings = num - (updatedOverview.monthlyExpenses || 0);
      updatedOverview.savingsRate = num > 0 ? Math.round((updatedOverview.savings / num) * 100) : 0;
      
      const currentMonthName = new Date().toLocaleString('en-US', { month: 'short' });
      const updatedIncomeVsExpenses = (data.incomeVsExpenses || []).map((m: any) => {
        if (m.month === currentMonthName || m.month === 'Sep') {
          return { ...m, income: num };
        }
        return m;
      });
      data.incomeVsExpenses = updatedIncomeVsExpenses;
    } else if (editingMetric.type === 'monthlyExpenses') {
      updatedOverview.monthlyExpenses = num;
      // Auto-recalculate savings & savings rate
      updatedOverview.savings = (updatedOverview.monthlyIncome || 0) - num;
      updatedOverview.savingsRate = updatedOverview.monthlyIncome > 0 
        ? Math.round((updatedOverview.savings / updatedOverview.monthlyIncome) * 100) 
        : 0;
      
      const currentMonthName = new Date().toLocaleString('en-US', { month: 'short' });
      const updatedIncomeVsExpenses = (data.incomeVsExpenses || []).map((m: any) => {
        if (m.month === currentMonthName || m.month === 'Sep') {
          return { ...m, expenses: num };
        }
        return m;
      });
      data.incomeVsExpenses = updatedIncomeVsExpenses;
    } else if (editingMetric.type === 'savings') {
      updatedOverview.savings = num;
      if (updatedOverview.monthlyIncome > 0) {
        updatedOverview.savingsRate = Math.round((num / updatedOverview.monthlyIncome) * 100);
      }
    }

    const updated = {
      ...data,
      overview: updatedOverview
    };
    updateData(updated);
    setEditingMetric(null);
  };

  // Helper to format dates like "14 Sep 2026"
  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      if (dateStr.includes('-')) {
        const [y, m, d] = dateStr.split('-').map(Number);
        if (y && m && d) {
          const date = new Date(y, m - 1, d);
          return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        }
      }
    } catch (e) {
      // fallback to original string
    }
    return dateStr;
  };

  // Handler for adding a transaction and dynamically updating all dependent cards
  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTxTitle.trim() || !newTxAmount) return;
    const amountNum = parseFloat(newTxAmount);
    if (isNaN(amountNum) || amountNum <= 0) return;

    const isIncome = newTxType === 'income';
    const displayDate = formatDisplayDate(newTxDate || new Date().toISOString().split('T')[0]);

    // 1. New Transaction item
    const newTx = {
      id: `tx-${Date.now()}`,
      title: newTxTitle.trim(),
      amount: isIncome ? amountNum : -amountNum,
      type: newTxType,
      category: newTxCategory,
      date: displayDate
    };

    // 2. Update Overview metrics
    const currentNetWorth = Number(data.overview.netWorth) || 0;
    const currentMonthlyIncome = Number(data.overview.monthlyIncome) || 0;
    const currentMonthlyExpenses = Number(data.overview.monthlyExpenses) || 0;

    const newNetWorth = isIncome ? currentNetWorth + amountNum : Math.max(0, currentNetWorth - amountNum);
    const newMonthlyIncome = isIncome ? currentMonthlyIncome + amountNum : currentMonthlyIncome;
    const newMonthlyExpenses = !isIncome ? currentMonthlyExpenses + amountNum : currentMonthlyExpenses;
    const newSavings = newMonthlyIncome - newMonthlyExpenses;
    const newSavingsRate = newMonthlyIncome > 0 ? Math.round((newSavings / newMonthlyIncome) * 100) : 0;

    const updatedOverview = {
      ...data.overview,
      netWorth: newNetWorth,
      monthlyIncome: newMonthlyIncome,
      monthlyExpenses: newMonthlyExpenses,
      savings: newSavings,
      savingsRate: newSavingsRate
    };

    // 3. Update Expense Breakdown (Donut Chart) if expense
    let updatedExpenseBreakdown = { ...data.expenseBreakdown };
    if (!isIncome) {
      const rawCategories = Array.isArray(data.expenseBreakdown?.categories)
        ? data.expenseBreakdown.categories
        : Array.isArray(data.expenseBreakdown)
        ? data.expenseBreakdown
        : [];
      
      const currentCategories = rawCategories.map((c: any) => ({ ...c }));
      const existingCatIdx = currentCategories.findIndex(
        (b: any) => (b.name || '').toLowerCase() === newTxCategory.toLowerCase() || (b.id || '').toLowerCase() === newTxCategory.toLowerCase()
      );

      if (existingCatIdx >= 0) {
        currentCategories[existingCatIdx] = {
          ...currentCategories[existingCatIdx],
          amount: (currentCategories[existingCatIdx].amount || 0) + amountNum
        };
      } else {
        const colors = ['#f87171', '#fb923c', '#facc15', '#2dd4bf', '#38bdf8', '#818cf8', '#c084fc', '#f472b6'];
        const color = colors[currentCategories.length % colors.length];
        currentCategories.push({
          id: newTxCategory.toLowerCase().replace(/\s+/g, '-'),
          name: newTxCategory,
          amount: amountNum,
          percentage: 0,
          color
        });
      }

      // Recalculate percentages
      const totalExpenseBreakdown = currentCategories.reduce((sum: number, item: any) => sum + (item.amount || 0), 0);
      const finalCategories = currentCategories.map((item: any) => ({
        ...item,
        percentage: totalExpenseBreakdown > 0 ? Math.round(((item.amount || 0) / totalExpenseBreakdown) * 100) : 0
      }));

      updatedExpenseBreakdown = {
        total: totalExpenseBreakdown,
        period: data.expenseBreakdown?.period || 'This Month',
        categories: finalCategories
      };
    }

    // 4. Update Budgets if expense
    let updatedBudgets = data.budgets || [];
    if (!isIncome && Array.isArray(updatedBudgets)) {
      updatedBudgets = updatedBudgets.map((b: any) => {
        if (
          (b.name || '').toLowerCase() === newTxCategory.toLowerCase() ||
          (b.id || '').toLowerCase() === newTxCategory.toLowerCase()
        ) {
          return {
            ...b,
            spent: (b.spent || 0) + amountNum
          };
        }
        return b;
      });
    }

    // 5. Update Income vs Expenses (Bar Chart) for the latest month (e.g. 'Sep')
    let updatedIncomeVsExpenses = [...(data.incomeVsExpenses || [])];
    if (updatedIncomeVsExpenses.length > 0) {
      const lastIdx = updatedIncomeVsExpenses.length - 1;
      const targetMonth = updatedIncomeVsExpenses[lastIdx];
      updatedIncomeVsExpenses[lastIdx] = {
        ...targetMonth,
        income: isIncome ? (targetMonth.income || 0) + amountNum : (targetMonth.income || 0),
        expenses: !isIncome ? (targetMonth.expenses || 0) + amountNum : (targetMonth.expenses || 0)
      };
    }

    // 6. Update master state & persistence
    const updated = {
      ...data,
      overview: updatedOverview,
      expenseBreakdown: updatedExpenseBreakdown,
      budgets: updatedBudgets,
      incomeVsExpenses: updatedIncomeVsExpenses,
      recentTransactions: [newTx, ...(data.recentTransactions || [])]
    };

    updateData(updated);

    // Reset Form
    setNewTxTitle('');
    setNewTxAmount('');
    setIsAddTxModalOpen(false);
  };

  // Handler for deleting a transaction and reverting all dependent cards
  const handleDeleteTransaction = (txId: string) => {
    const tx = (data.recentTransactions || []).find((t: any) => t.id === txId);
    if (!tx) return;

    const isIncome = tx.type === 'income' || tx.amount > 0;
    const absAmount = Math.abs(tx.amount);

    // 1. Overview
    const curNetWorth = Number(data.overview.netWorth) || 0;
    const curIncome = Number(data.overview.monthlyIncome) || 0;
    const curExpenses = Number(data.overview.monthlyExpenses) || 0;

    const newNetWorth = isIncome ? Math.max(0, curNetWorth - absAmount) : curNetWorth + absAmount;
    const newIncome = isIncome ? Math.max(0, curIncome - absAmount) : curIncome;
    const newExpenses = !isIncome ? Math.max(0, curExpenses - absAmount) : curExpenses;
    const newSavings = newIncome - newExpenses;
    const newSavingsRate = newIncome > 0 ? Math.round((newSavings / newIncome) * 100) : 0;

    const updatedOverview = {
      ...data.overview,
      netWorth: newNetWorth,
      monthlyIncome: newIncome,
      monthlyExpenses: newExpenses,
      savings: newSavings,
      savingsRate: newSavingsRate
    };

    // 2. Expense breakdown if expense
    let updatedExpenseBreakdown = { ...data.expenseBreakdown };
    if (!isIncome && updatedExpenseBreakdown && Array.isArray(updatedExpenseBreakdown.categories)) {
      const updatedCats = updatedExpenseBreakdown.categories.map((c: any) => {
        if (
          (c.name || '').toLowerCase() === (tx.category || '').toLowerCase() ||
          (c.id || '').toLowerCase() === (tx.category || '').toLowerCase()
        ) {
          return {
            ...c,
            amount: Math.max(0, (c.amount || 0) - absAmount)
          };
        }
        return c;
      });
      const newTotal = updatedCats.reduce((sum: number, c: any) => sum + (c.amount || 0), 0);
      updatedExpenseBreakdown = {
        ...updatedExpenseBreakdown,
        total: newTotal,
        categories: updatedCats.map((c: any) => ({
          ...c,
          percentage: newTotal > 0 ? Math.round(((c.amount || 0) / newTotal) * 100) : 0
        }))
      };
    }

    // 3. Budgets if expense
    let updatedBudgets = data.budgets;
    if (!isIncome && Array.isArray(data.budgets)) {
      updatedBudgets = data.budgets.map((b: any) => {
        if (
          (b.name || '').toLowerCase() === (tx.category || '').toLowerCase() ||
          (b.id || '').toLowerCase() === (tx.category || '').toLowerCase()
        ) {
          return {
            ...b,
            spent: Math.max(0, (b.spent || 0) - absAmount)
          };
        }
        return b;
      });
    }

    // 4. incomeVsExpenses
    let updatedIncomeVsExpenses = [...(data.incomeVsExpenses || [])];
    if (updatedIncomeVsExpenses.length > 0) {
      const lastIdx = updatedIncomeVsExpenses.length - 1;
      const targetMonth = updatedIncomeVsExpenses[lastIdx];
      updatedIncomeVsExpenses[lastIdx] = {
        ...targetMonth,
        income: isIncome ? Math.max(0, (targetMonth.income || 0) - absAmount) : targetMonth.income,
        expenses: !isIncome ? Math.max(0, (targetMonth.expenses || 0) - absAmount) : targetMonth.expenses
      };
    }

    // 5. Filter out transaction
    const updatedTransactions = (data.recentTransactions || []).filter((t: any) => t.id !== txId);

    const updated = {
      ...data,
      overview: updatedOverview,
      expenseBreakdown: updatedExpenseBreakdown,
      budgets: updatedBudgets,
      incomeVsExpenses: updatedIncomeVsExpenses,
      recentTransactions: updatedTransactions
    };

    updateData(updated);
  };

  const formatCurrency = (val: number, hideWhenHidden = false) => {
    if (hideWhenHidden && !showNetWorth) return '••••••';
    const isNeg = (val || 0) < 0;
    const abs = Math.abs(Math.round(val || 0));
    return `${isNeg ? '- ' : ''}₹${abs.toLocaleString('en-IN')}`;
  };

  const handleCopyJson = () => {
    const sanitized = enforceSixMonthWindow(data);
    navigator.clipboard.writeText(JSON.stringify(sanitized, null, 2)).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const handleDownloadJson = () => {
    const sanitized = enforceSixMonthWindow(data);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sanitized, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `wealth.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setRollNotice(`Downloaded single wealth.json with strict 6-month window (${sanitized.activeWindow?.startMonth || 'Apr'} - ${sanitized.activeWindow?.endMonth || 'Sep'}).`);
    setTimeout(() => setRollNotice(null), 4000);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && parsed.overview) {
          const sanitized = enforceSixMonthWindow(parsed);
          updateData(sanitized);
          setIsJsonModalOpen(false);
          setRollNotice(`Imported wealth data with strict 6-month window (${sanitized.activeWindow?.startMonth} - ${sanitized.activeWindow?.endMonth})!`);
          setTimeout(() => setRollNotice(null), 4000);
        } else {
          alert('Invalid wealth.json format: missing overview object.');
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetToDefault = () => {
    if (confirm('Reset wealth data back to default 6-month baseline (Apr - Sep)? Any unsaved local edits will be replaced.')) {
      const sanitized = enforceSixMonthWindow(initialWealthData);
      updateData(sanitized);
      setIsJsonModalOpen(false);
      setRollNotice("Reset to default 6-month baseline (Apr - Sep).");
      setTimeout(() => setRollNotice(null), 3500);
    }
  };

  // Filtered transactions list based on search and category tab
  const filteredTransactions = useMemo(() => {
    const list = data.recentTransactions || [];
    const q = txSearch.toLowerCase().trim();
    return list.filter((tx: any) => {
      const isIncome = tx.type === 'income' || tx.amount > 0;
      if (txFilter === 'income' && !isIncome) return false;
      if (txFilter === 'expense' && isIncome) return false;
      if (q) {
        const matchTitle = (tx.title || '').toLowerCase().includes(q);
        const matchCategory = (tx.category || '').toLowerCase().includes(q);
        return matchTitle || matchCategory;
      }
      return true;
    });
  }, [data.recentTransactions, txFilter, txSearch]);

  // Financial Runway & Spending Velocity Analytics
  const netWorth = Number(data.overview?.netWorth) || 0;
  const monthlyExpenses = Math.max(1, Number(data.overview?.monthlyExpenses) || 1);
  const monthlyIncome = Number(data.overview?.monthlyIncome) || 0;
  const monthlySavings = Number(data.overview?.savings) || (monthlyIncome - monthlyExpenses);
  const savingsRate = monthlyIncome > 0 ? Math.round((monthlySavings / monthlyIncome) * 100) : (data.overview?.savingsRate || 0);

  const runwayMonths = monthlyExpenses > 0 ? (netWorth / monthlyExpenses).toFixed(1) : '0.0';
  const runwayNum = parseFloat(runwayMonths) || 0;
  const runwayProgress = Math.min(100, Math.round((runwayNum / 12) * 100));

  const dailyBurn = Math.round(monthlyExpenses / 30);
  const dailyIncome = Math.round(monthlyIncome / 30);
  const dailyNet = Math.round(monthlySavings / 30);

  // Top Outflow Category
  const sortedCategories = useMemo(() => {
    const cats = data.expenseBreakdown?.categories || [];
    return [...cats].sort((a: any, b: any) => (b.amount || 0) - (a.amount || 0));
  }, [data.expenseBreakdown]);

  const topCategory = sortedCategories[0] || { name: 'None', amount: monthlyExpenses, percentage: monthlyExpenses > 0 ? 100 : 0 };

  // Chart aggregation for period summary
  const displayedChartData = useMemo(() => {
    const raw = data.incomeVsExpenses || [];
    if (chartRange === '6 Months') {
      return raw.slice(-6);
    }
    return raw;
  }, [data.incomeVsExpenses, chartRange]);

  const totalPeriodInflow = useMemo(() => {
    return displayedChartData.reduce((acc: number, item: any) => acc + (item.income || 0), 0);
  }, [displayedChartData]);

  const totalPeriodOutflow = useMemo(() => {
    return displayedChartData.reduce((acc: number, item: any) => acc + (item.expenses || 0), 0);
  }, [displayedChartData]);

  const netPeriodSurplus = totalPeriodInflow - totalPeriodOutflow;

  // Upcoming Bills & Subscriptions & Safe-to-Spend Telemetry
  const billsTelemetry = useMemo(() => {
    const rawPayments = data.upcomingPayments || [];
    const subscriptions = data.subscriptions || [];

    const totalUpcomingAmount = rawPayments.reduce((sum: number, b: any) => sum + (Number(b.amount) || 0), 0);
    const pendingPayments = rawPayments.filter((b: any) => !paidBills[b.id]);
    const paidPayments = rawPayments.filter((b: any) => paidBills[b.id]);
    const pendingTotal = pendingPayments.reduce((sum: number, b: any) => sum + (Number(b.amount) || 0), 0);

    const totalMonthlySubs = subscriptions.reduce((sum: number, s: any) => sum + (Number(s.cost) || 0), 0);
    const totalYearlySubs = totalMonthlySubs * 12;

    // Safe-to-Spend Math:
    // Calendar month progress: September has 30 days. Current date: ~16th.
    // Days remaining = 14 days.
    const monthlyIncome = Number(data.overview?.monthlyIncome) || 0;
    const monthlyExpenses = Number(data.overview?.monthlyExpenses) || 0;
    
    // Total spent so far this month from recent transactions
    const spentSoFar = (data.recentTransactions || [])
      .filter((t: any) => t.type === 'expense' || t.amount < 0)
      .reduce((sum: number, t: any) => sum + Math.abs(t.amount || 0), 0);
    const remainingSpendable = Math.max(0, monthlyExpenses - spentSoFar);
    const daysRemaining = 14;
    const safeDailySpend = Math.round(remainingSpendable / daysRemaining);

    // Filtered list
    let displayBills = rawPayments;
    if (billsFilter === 'pending') {
      displayBills = pendingPayments;
    } else if (billsFilter === 'paid') {
      displayBills = paidPayments;
    }

    const nextDue = pendingPayments[0] || null;

    return {
      rawPayments,
      subscriptions,
      displayBills,
      totalUpcomingAmount,
      pendingPayments,
      paidPayments,
      pendingTotal,
      totalMonthlySubs,
      totalYearlySubs,
      monthlyIncome,
      monthlyExpenses,
      spentSoFar,
      remainingSpendable,
      daysRemaining,
      safeDailySpend,
      nextDue,
    };
  }, [data.upcomingPayments, data.subscriptions, paidBills, billsFilter, data.overview]);

  const toggleBillPaid = (billId: string) => {
    setPaidBills(prev => ({
      ...prev,
      [billId]: !prev[billId]
    }));
  };

  const handleDeleteBill = (billId: string) => {
    const updated = {
      ...data,
      upcomingPayments: (data.upcomingPayments || []).filter((b: any) => b.id !== billId)
    };
    updateData(updated);
  };

  const handleDeleteSubscription = (subId: string) => {
    const updated = {
      ...data,
      subscriptions: (data.subscriptions || []).filter((s: any) => s.id !== subId)
    };
    updateData(updated);
  };

  const handleAddBillOrSub = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(newBillAmount);
    if (!newBillTitle.trim() || isNaN(amountNum) || amountNum <= 0) return;

    if (newBillType === 'bill') {
      const newBill = {
        id: `up-${Date.now()}`,
        title: newBillTitle.trim(),
        amount: amountNum,
        day: newBillDay.trim() || `${new Date().getDate()}`,
        month: newBillMonth || 'Sep',
        daysLeft: newBillDaysLeft.trim() ? `${newBillDaysLeft.trim()} days` : 'Soon'
      };
      const updated = {
        ...data,
        upcomingPayments: [newBill, ...(data.upcomingPayments || [])]
      };
      updateData(updated);
    } else {
      const newSub = {
        id: `sub-${Date.now()}`,
        name: newBillTitle.trim(),
        cost: amountNum,
        period: 'month',
        status: 'Active',
        icon: 'credit-card'
      };
      const updated = {
        ...data,
        subscriptions: [...(data.subscriptions || []), newSub]
      };
      updateData(updated);
    }

    setIsAddBillModalOpen(false);
    setNewBillTitle('');
    setNewBillAmount('');
    setNewBillDay('');
    setNewBillDaysLeft('');
  };

  return (
    <div className="collection-page ledger-page flex flex-col gap-6 max-w-[1520px] mx-auto w-full pb-16 font-sans text-zinc-100">
      
      <CollectionHeader title="Wealth" subtitle="Balances, spending and scheduled payments." action="Add transaction"
        onAdd={() => setIsAddTxModalOpen(true)} file="wealth" copied={isCopied}
        onCopy={handleCopyJson} onSync={() => setIsJsonModalOpen(true)} onRoll={handleGenerateSixMonthJson}>
        <div className="ledger-receipt">
          <span className="print-label">Monthly statement</span>
          <div><span>Income</span><b>{formatCurrency(data.overview.monthlyIncome)}</b></div>
          <div><span>Expenses</span><b>{formatCurrency(data.overview.monthlyExpenses)}</b></div>
          <div className="receipt-total"><span>Cash flow</span><b>{formatCurrency(data.overview.savings)}</b></div>
        </div>
      </CollectionHeader>

      {/* 6-Month Rolling Window Notification Banner */}
      <AnimatePresence>
        {rollNotice && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-zinc-900/90 to-teal-950/80 border border-emerald-500/40 shadow-xl flex items-center justify-between gap-4 text-xs"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                <CalendarRange size={16} />
              </div>
              <div>
                <span className="font-bold text-white block">6-Month Rolling Window Policy</span>
                <span className="text-emerald-300/90 text-[11px] leading-relaxed mt-0.5 block">{rollNotice}</span>
              </div>
            </div>
            <button
              onClick={() => setRollNotice(null)}
              className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors shrink-0"
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. TOP 4 KEY STAT METRIC CARDS */}
      <div className="ledger-summary grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4.5">
        {/* CARD 1: Net Worth with Eye Toggle & Edit Button */}
        <div className="bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 relative overflow-hidden shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-zinc-400 text-xs font-medium">Net Worth</span>
                <button 
                  onClick={() => setShowNetWorth(!showNetWorth)}
                  className="text-zinc-500 hover:text-zinc-300 transition-colors"
                  title={showNetWorth ? "Hide Net Worth" : "Show Net Worth"}
                >
                  {showNetWorth ? <Eye size={15} /> : <EyeOff size={15} />}
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setEditingMetric({
                      type: 'netWorth',
                      label: 'Net Worth',
                      value: data.overview.netWorth
                    });
                    setEditMetricInput(String(data.overview.netWorth));
                  }}
                  className="p-1 rounded-lg text-zinc-500 hover:text-emerald-400 hover:bg-white/5 transition-colors"
                  title="Edit Net Worth"
                >
                  <Edit2 size={13} />
                </button>
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <ArrowUpRight size={13} />
                </div>
              </div>
            </div>

            <div className="flex items-baseline gap-2.5 mt-2">
              <span className="text-2xl sm:text-3xl font-bold text-emerald-400 tracking-tight">
                {formatCurrency(data.overview.netWorth, true)}
              </span>
              <span className="flex items-center text-xs font-semibold text-emerald-400">
                <ArrowUp size={12} className="mr-0.5" />
                {data.overview.netWorthChange}%
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">vs last month</p>
          </div>
        </div>

        {/* CARD 2: Monthly Income with Edit Button */}
        <div className="bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 shadow-lg flex items-start justify-between">
          <div className="w-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <ArrowDown size={18} />
                </div>
                <div>
                  <span className="text-zinc-400 text-xs font-medium">Monthly Income</span>
                  <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-0.5">
                    {formatCurrency(data.overview.monthlyIncome)}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditingMetric({
                    type: 'monthlyIncome',
                    label: 'Monthly Income',
                    value: data.overview.monthlyIncome
                  });
                  setEditMetricInput(String(data.overview.monthlyIncome));
                }}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-emerald-400 hover:bg-white/5 transition-colors self-start"
                title="Edit Monthly Income"
              >
                <Edit2 size={13} />
              </button>
            </div>
            <div className="flex items-center gap-2 mt-2 pl-13">
              <span className="flex items-center text-xs font-semibold text-emerald-400">
                <ArrowUp size={12} className="mr-0.5" />
                +{data.overview.monthlyIncomeChange}%
              </span>
              <span className="text-[11px] text-zinc-500">vs last month</span>
            </div>
          </div>
        </div>

        {/* CARD 3: Monthly Expenses with Edit Button */}
        <div className="bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 shadow-lg flex items-start justify-between">
          <div className="w-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                  <ArrowUp size={18} />
                </div>
                <div>
                  <span className="text-zinc-400 text-xs font-medium">Monthly Expenses</span>
                  <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-0.5">
                    {formatCurrency(data.overview.monthlyExpenses)}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditingMetric({
                    type: 'monthlyExpenses',
                    label: 'Monthly Expenses',
                    value: data.overview.monthlyExpenses
                  });
                  setEditMetricInput(String(data.overview.monthlyExpenses));
                }}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-white/5 transition-colors self-start"
                title="Edit Monthly Expenses"
              >
                <Edit2 size={13} />
              </button>
            </div>
            <div className="flex items-center gap-2 mt-2 pl-13">
              <span className="flex items-center text-xs font-semibold text-rose-400">
                <ArrowUp size={12} className="mr-0.5" />
                +{data.overview.monthlyExpensesChange}%
              </span>
              <span className="text-[11px] text-zinc-500">vs last month</span>
            </div>
          </div>
        </div>

        {/* CARD 4: Monthly Cashflow with Edit Button */}
        <div className="bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 shadow-lg flex items-start justify-between">
          <div className="w-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
                  <Wallet size={20} />
                </div>
                <div>
                  <span className="text-zinc-400 text-xs font-medium">Monthly Cashflow</span>
                  <div className={`text-2xl sm:text-3xl font-bold tracking-tight mt-0.5 ${
                    data.overview.savings >= 0 ? 'text-white' : 'text-rose-400'
                  }`}>
                    {formatCurrency(data.overview.savings)}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditingMetric({
                    type: 'savings',
                    label: 'Monthly Cashflow',
                    value: data.overview.savings
                  });
                  setEditMetricInput(String(data.overview.savings));
                }}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-cyan-400 hover:bg-white/5 transition-colors self-start"
                title="Edit Monthly Cashflow"
              >
                <Edit2 size={13} />
              </button>
            </div>
            <div className="flex items-center gap-2 mt-2 pl-13">
              <span className={`text-xs font-semibold ${data.overview.savings >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {data.overview.savingsRate}%
              </span>
              <span className="text-[11px] text-zinc-500">Savings rate</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CORE COMMAND CENTER: RECENT TRANSACTIONS (PRIMARY LEDGER) & EXPENSE BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* PANEL 1: Recent Transactions (7 cols) - THE HEART OF WEALTH DATA */}
        <div className="lg:col-span-7 bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between">
          <div>
            {/* Header & Controls */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">Recent Transactions</h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] font-semibold">
                    {(data.recentTransactions || []).length} total
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Transactions update your balances and spending breakdown.
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button 
                  onClick={() => setIsAddTxModalOpen(true)}
                  className="w-full sm:w-auto text-xs px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all active:scale-95"
                  title="Add Transaction"
                >
                  <Plus size={15} strokeWidth={2.5} />
                  <span>Add Transaction</span>
                </button>
              </div>
            </div>

            {/* Filter Tabs & Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 py-3">
              {/* Type Filter Pills */}
              <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1 rounded-xl border border-white/5 shrink-0">
                {(['all', 'income', 'expense'] as const).map((filterType) => {
                  const isActive = txFilter === filterType;
                  return (
                    <button
                      key={filterType}
                      onClick={() => setTxFilter(filterType)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                        isActive
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {filterType}
                    </button>
                  );
                })}
              </div>

              {/* Search Filter */}
              <div className="relative flex-1 max-w-xs">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Search ledger entries..."
                  className="w-full bg-zinc-900/80 border border-white/10 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                />
                {txSearch && (
                  <button
                    onClick={() => setTxSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Transaction Items List - 3 to 4 items visible, scroll for the rest */}
            <div className="flex flex-col gap-2.5 my-2 max-h-[285px] overflow-y-auto pr-1">
              {filteredTransactions.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-zinc-500 mb-2.5">
                    <Search size={20} />
                  </div>
                  <p className="text-sm font-semibold text-zinc-300">No transactions found</p>
                  <p className="text-xs text-zinc-500 mt-1 max-w-xs">
                    {txSearch ? "Try adjusting your search filter." : "Click 'Add Transaction' above to record your first ledger entry."}
                  </p>
                </div>
              ) : (
                filteredTransactions.map((tx: any) => {
                  const isIncome = tx.type === 'income' || tx.amount > 0;
                  const absVal = Math.abs(tx.amount || 0);

                  return (
                    <div 
                      key={tx.id} 
                      className="ledger-entry group flex items-center justify-between p-3 rounded-xl bg-zinc-900/60 hover:bg-zinc-900 border border-white/5 hover:border-white/15 transition-all text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isIncome 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {isIncome ? <ArrowDown size={18} /> : <ArrowUp size={18} />}
                        </div>
                        <div>
                          <span className="font-semibold text-zinc-100 block text-xs sm:text-sm">{tx.title}</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-[10px] text-zinc-400 font-medium">
                              {tx.category || (isIncome ? 'Income' : 'Expense')}
                            </span>
                            <span className="text-[11px] text-zinc-500">{tx.date}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className={`font-bold font-mono block text-xs sm:text-sm ${
                            isIncome ? 'text-emerald-400' : 'text-rose-400'
                          }`}>
                            {isIncome ? `+ ₹${absVal.toLocaleString('en-IN')}` : `- ₹${absVal.toLocaleString('en-IN')}`}
                          </span>
                        </div>

                        {/* Quick Delete Action */}
                        <button
                          onClick={() => {
                            if (confirm(`Remove transaction "${tx.title}" (${isIncome ? '+' : '-'}₹${absVal})? All associated stats will be rolled back.`)) {
                              handleDeleteTransaction(tx.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all"
                          title="Delete transaction and reverse financial impact"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-3 mt-2 border-t border-white/5 flex items-center justify-between text-xs text-zinc-500">
            <span>Live synchronization with Net Worth, Cash Flow & Breakdown</span>
            <span className="font-mono text-[11px] text-zinc-400">Total: {formatCurrency(data.overview.netWorth)}</span>
          </div>
        </div>

        {/* PANEL 2: Expense Breakdown (5 cols) Donut Chart */}
        <div className="lg:col-span-5 bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-white">Expense Breakdown</h3>
                <p className="text-xs text-zinc-400 mt-0.5">Categorical distribution this month</p>
              </div>
              <div className="relative">
                <select 
                  value={expensePeriod}
                  onChange={(e: any) => setExpensePeriod(e.target.value)}
                  className="bg-zinc-900/80 border border-white/10 text-zinc-300 text-xs rounded-xl px-2.5 py-1 pr-6 appearance-none cursor-pointer focus:outline-none focus:border-emerald-500"
                >
                  <option value="This Month">This Month</option>
                  <option value="Last Month">Last Month</option>
                  <option value="This Year">This Year</option>
                </select>
                <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
              </div>
            </div>

            {/* Donut Chart and Legend */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center my-2">
              {/* Left Donut Recharts */}
              <div className="sm:col-span-6 h-48 relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={(data.expenseBreakdown?.categories || []).length > 0 ? data.expenseBreakdown.categories : [{ name: 'Empty', amount: 1, color: '#27272a' }]}
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={76}
                      paddingAngle={(data.expenseBreakdown?.categories || []).length > 0 ? 3 : 0}
                      dataKey="amount"
                    >
                      {((data.expenseBreakdown?.categories || []).length > 0 ? data.expenseBreakdown.categories : [{ name: 'Empty', amount: 1, color: '#27272a' }]).map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color || '#27272a'} stroke="transparent" />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-base sm:text-lg font-bold text-white tracking-tight font-mono">
                    {formatCurrency(data.expenseBreakdown?.total || data.overview.monthlyExpenses)}
                  </span>
                  <span className="text-[10px] text-zinc-400">Total Spent</span>
                </div>
              </div>

              {/* Right Side Categories */}
              <div className="sm:col-span-6 flex flex-col gap-2 py-1 max-h-[210px] overflow-y-auto pr-1">
                {(data.expenseBreakdown?.categories || []).length === 0 ? (
                  <div className="py-8 text-center text-zinc-500 text-xs">
                    No expense categories recorded yet.
                  </div>
                ) : (
                  (data.expenseBreakdown?.categories || []).map((cat: any) => (
                    <div key={cat.id || cat.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color || '#10b981' }} />
                        <span className="text-zinc-300 font-medium truncate max-w-[90px]">{cat.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-300 font-medium font-mono">{formatCurrency(cat.amount)}</span>
                        <span className="text-zinc-500 font-mono w-7 text-right text-[11px]">{cat.percentage}%</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs text-zinc-500">
            <span>Synced automatically with expenses</span>
            <button 
              onClick={() => setIsAddTxModalOpen(true)}
              className="text-emerald-400 hover:text-emerald-300 font-semibold"
            >
              + Log Expense
            </button>
          </div>
        </div>
      </div>

      {/* 4. CASH FLOW DYNAMICS & FINANCIAL RUNWAY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* PANEL 1: Income vs Expenses Grouped Bar Chart (7 cols) */}
        <div className="lg:col-span-7 bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">Income vs Expenses</h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-semibold">
                    Net: {netPeriodSurplus >= 0 ? '+' : ''}{formatCurrency(netPeriodSurplus)}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">Historical cash flow & capital retention trajectory</p>
              </div>
              <div className="flex items-center gap-3 self-end sm:self-auto">
                <div className="flex items-center gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#10b981]" />
                    <span className="text-zinc-400 text-[11px]">Income</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#f87171]" />
                    <span className="text-zinc-400 text-[11px]">Expenses</span>
                  </div>
                </div>
                <div className="px-3 py-1 bg-zinc-900/80 border border-white/10 rounded-xl text-xs font-mono text-zinc-300 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>Rolling 6M ({data.activeWindow?.startMonth || 'Apr'} – {data.activeWindow?.endMonth || 'Sep'})</span>
                </div>
              </div>
            </div>

            <div className="h-64 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={displayedChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <XAxis dataKey="month" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                  <RechartsTooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const inc = Number(payload[0]?.value) || 0;
                        const exp = Number(payload[1]?.value) || 0;
                        const net = inc - exp;
                        return (
                          <div className="bg-zinc-900 border border-white/15 rounded-xl p-3 shadow-2xl text-xs font-mono">
                            <p className="font-bold text-white mb-1.5">{label}</p>
                            <div className="flex items-center justify-between gap-4 text-emerald-400">
                              <span>Income:</span>
                              <span className="font-bold">₹{inc.toLocaleString('en-IN')}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 text-rose-400 mt-1">
                              <span>Expenses:</span>
                              <span className="font-bold">₹{exp.toLocaleString('en-IN')}</span>
                            </div>
                            <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between gap-4">
                              <span className="text-zinc-400">Net Flow:</span>
                              <span className={`font-bold ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {net >= 0 ? '+' : ''}₹{net.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="expenses" fill="#f87171" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-3.5 mt-2 border-t border-white/5 grid grid-cols-3 gap-2 text-xs">
            <div className="flex flex-col">
              <span className="text-zinc-500 text-[11px]">Period Inflow</span>
              <span className="font-mono font-bold text-emerald-400 text-sm mt-0.5">
                {formatCurrency(totalPeriodInflow)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-zinc-500 text-[11px]">Period Outflow</span>
              <span className="font-mono font-bold text-rose-400 text-sm mt-0.5">
                {formatCurrency(totalPeriodOutflow)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-zinc-500 text-[11px]">Net Retention</span>
              <span className={`font-mono font-bold text-sm mt-0.5 ${netPeriodSurplus >= 0 ? 'text-cyan-400' : 'text-rose-400'}`}>
                {netPeriodSurplus >= 0 ? '+' : ''}{formatCurrency(netPeriodSurplus)}
              </span>
            </div>
          </div>
        </div>

        {/* PANEL 2: Financial Runway & Spending Velocity (5 cols) */}
        <div className="lg:col-span-5 bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <ShieldCheck size={17} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">Financial Runway & Velocity</h3>
                  <p className="text-xs text-zinc-400">Sustainability & burn analysis</p>
                </div>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md font-semibold border ${
                runwayNum >= 6 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                  : runwayNum >= 3
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
              }`}>
                {runwayNum >= 6 ? 'HEALTHY' : runwayNum >= 3 ? 'MODERATE' : 'ATTENTION'}
              </span>
            </div>

            {/* Runway Meter Block */}
            <div className="my-4 p-4 rounded-xl bg-zinc-900/60 border border-white/5">
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-xs text-zinc-400 font-medium">Emergency Runway Cushion</span>
                <span className="font-mono text-2xl font-black text-white">
                  {runwayMonths} <span className="text-xs font-normal text-zinc-400">Months</span>
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-white/5 mt-2">
                <div 
                  className={`h-full rounded-full transition-all duration-700 ${
                    runwayNum >= 6 
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-400' 
                      : runwayNum >= 3 
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-400' 
                      : 'bg-gradient-to-r from-rose-500 to-rose-400'
                  }`}
                  style={{ width: `${runwayProgress}%` }}
                />
              </div>

              <p className="text-[11px] text-zinc-400 mt-2.5 leading-relaxed">
                At your current outflow of <span className="text-zinc-200 font-semibold">{formatCurrency(monthlyExpenses)}/mo</span>, your liquid net worth sustains standard living for <span className="text-emerald-400 font-bold">{runwayMonths} months</span> without any new income.
              </p>
            </div>

            {/* Velocity & Retention 2-Col Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-zinc-900/40 border border-white/5 flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
                  <Flame size={13} className="text-rose-400" />
                  <span>Daily Living Burn</span>
                </div>
                <div className="text-base font-bold font-mono text-white">
                  {formatCurrency(dailyBurn)}
                  <span className="text-[10px] text-zinc-400 font-normal"> / day</span>
                </div>
                <span className="text-[10px] text-zinc-500 mt-1 font-mono">
                  Inflow: {formatCurrency(dailyIncome)}/day
                </span>
              </div>

              <div className="p-3 rounded-xl bg-zinc-900/40 border border-white/5 flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
                  <Zap size={13} className="text-cyan-400" />
                  <span>Capital Retention</span>
                </div>
                <div className="text-base font-bold font-mono text-cyan-400">
                  {savingsRate}%
                  <span className="text-[10px] text-zinc-400 font-normal"> saved</span>
                </div>
                <span className="text-[10px] text-zinc-500 mt-1 font-mono">
                  +{formatCurrency(dailyNet)}/day net
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-white/5 flex items-center justify-between text-xs text-zinc-400">
            <span>Largest Outflow: <strong className="text-zinc-200">{topCategory.name}</strong></span>
            <span className="font-mono text-zinc-300">{formatCurrency(topCategory.amount)} ({topCategory.percentage}%)</span>
          </div>
        </div>
      </div>

      {/* 5. UPCOMING BILLS & RECURRING COMMITMENTS */}
      <div className="bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 sm:p-7 shadow-xl flex flex-col gap-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-md shadow-emerald-500/10">
              <Calendar size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">Upcoming Bills & Subscriptions</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-semibold">
                  {billsTelemetry.pendingPayments.length} Pending Due
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Scheduled payments, monthly subscriptions, and your daily safe-to-spend allowance
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setIsAddBillModalOpen(true)}
              className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 hover:text-white text-xs font-semibold transition-all shadow-sm w-full sm:w-auto cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Bill / Subscription</span>
            </button>
          </div>
        </div>

        {/* Top 3 Metric Cards: Daily Safe-to-Spend, Total Pending Outflow, Monthly Subscriptions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Safe-to-Spend */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-emerald-500/30 ring-1 ring-emerald-500/15 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={14} />
                Daily Safe-to-Spend
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                ON TRACK
              </span>
            </div>
            <div className="my-3">
              <div className="text-3xl font-black font-mono text-white tracking-tight">
                {formatCurrency(billsTelemetry.safeDailySpend)}
                <span className="text-sm font-normal text-zinc-400 font-sans ml-1">/ day</span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                {billsTelemetry.daysRemaining} days left in month · {formatCurrency(billsTelemetry.remainingSpendable)} spendable cushion
              </p>
            </div>
            <div className="pt-2.5 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-500">
              <span>Monthly Budget: {formatCurrency(billsTelemetry.monthlyExpenses)}</span>
              <span className="text-emerald-400 font-medium">Safe Margin</span>
            </div>
          </div>

          {/* Card 2: Upcoming Scheduled Bills */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Clock size={14} className="text-amber-400" />
                Scheduled Obligations
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                {billsTelemetry.pendingPayments.length} DUE SOON
              </span>
            </div>
            <div className="my-3">
              <div className="text-3xl font-black font-mono text-white tracking-tight">
                {formatCurrency(billsTelemetry.pendingTotal)}
              </div>
              <p className="text-xs text-zinc-400 mt-1 truncate">
                {billsTelemetry.nextDue ? (
                  <>Next: <strong className="text-zinc-200">{billsTelemetry.nextDue.title}</strong> ({formatCurrency(billsTelemetry.nextDue.amount)}) in {billsTelemetry.nextDue.daysLeft}</>
                ) : (
                  'All upcoming bills marked paid'
                )}
              </p>
            </div>
            <div className="pt-2.5 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-500">
              <span>Total Scheduled: {formatCurrency(billsTelemetry.totalUpcomingAmount)}</span>
              <span className="text-zinc-400 font-mono">{billsTelemetry.paidPayments.length} Paid</span>
            </div>
          </div>

          {/* Card 3: Active Subscriptions */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard size={14} className="text-cyan-400" />
                Recurring Subscriptions
              </span>
              <div className="flex items-center bg-zinc-950 p-0.5 rounded-lg border border-white/10 text-[10px]">
                <button
                  type="button"
                  onClick={() => setSubCycle('month')}
                  className={`px-2 py-0.5 rounded-md transition-all font-medium cursor-pointer ${subCycle === 'month' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-zinc-200'}`}
                >
                  Mo
                </button>
                <button
                  type="button"
                  onClick={() => setSubCycle('year')}
                  className={`px-2 py-0.5 rounded-md transition-all font-medium cursor-pointer ${subCycle === 'year' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-zinc-200'}`}
                >
                  Yr
                </button>
              </div>
            </div>
            <div className="my-3">
              <div className="text-3xl font-black font-mono text-cyan-400 tracking-tight">
                {subCycle === 'month' ? formatCurrency(billsTelemetry.totalMonthlySubs) : formatCurrency(billsTelemetry.totalYearlySubs)}
                <span className="text-sm font-normal text-zinc-400 font-sans ml-1">{subCycle === 'month' ? '/ mo' : '/ yr'}</span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                {billsTelemetry.subscriptions.length} active subscriptions ({formatCurrency(billsTelemetry.totalYearlySubs)}/yr commitment)
              </p>
            </div>
            <div className="pt-2.5 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-500">
              <span>Auto-Debit Active</span>
              <span className="text-cyan-400 font-medium">4 Services</span>
            </div>
          </div>
        </div>

        {/* Two-Column Grid: Scheduled Bills on Left (7 cols), Subscriptions List on Right (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Scheduled Bills */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-1">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Upcoming Due Dates
                </h4>
                <span className="text-xs font-mono text-zinc-500">
                  ({billsTelemetry.displayBills.length})
                </span>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1 bg-zinc-950/80 p-0.5 rounded-lg border border-white/5 text-xs">
                {(['all', 'pending', 'paid'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setBillsFilter(filter)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-all cursor-pointer ${
                      billsFilter === filter
                        ? 'bg-zinc-800 text-white shadow-sm font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {/* List of Bills */}
            <div className="flex flex-col gap-2.5">
              {billsTelemetry.displayBills.length === 0 ? (
                <div className="p-8 rounded-2xl bg-zinc-900/30 border border-white/5 text-center text-zinc-500 text-xs">
                  No {billsFilter !== 'all' ? billsFilter : ''} bills found.
                </div>
              ) : (
                billsTelemetry.displayBills.map((bill: any) => {
                  const isPaid = !!paidBills[bill.id];
                  return (
                    <div
                      key={bill.id}
                      className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        isPaid
                          ? 'bg-zinc-900/20 border-white/5 opacity-60'
                          : 'bg-zinc-900/50 hover:bg-zinc-900/80 border-white/10 hover:border-emerald-500/30'
                      }`}
                    >
                      {/* Date Block */}
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center border shrink-0 font-mono ${
                          isPaid
                            ? 'bg-zinc-800/40 border-white/5 text-zinc-500'
                            : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                        }`}>
                          <span className="text-sm font-black leading-none">{bill.day || '15'}</span>
                          <span className="text-[10px] uppercase tracking-wider mt-0.5 font-sans font-semibold text-zinc-400">{bill.month || 'Sep'}</span>
                        </div>

                        {/* Title and Countdown */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h5 className={`text-sm font-semibold truncate ${isPaid ? 'line-through text-zinc-400' : 'text-white'}`}>
                              {bill.title}
                            </h5>
                            {isPaid ? (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold flex items-center gap-1">
                                <Check size={10} /> PAID
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 font-medium">
                                {bill.daysLeft}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            Due date: {bill.day} {bill.month || 'Sep'}
                          </p>
                        </div>
                      </div>

                      {/* Right: Amount & Actions */}
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className={`text-sm font-bold font-mono ${isPaid ? 'line-through text-zinc-500' : 'text-white'}`}>
                            {formatCurrency(bill.amount)}
                          </div>
                        </div>

                        {/* Mark Paid Button */}
                        <button
                          type="button"
                          onClick={() => toggleBillPaid(bill.id)}
                          title={isPaid ? "Mark as unpaid" : "Mark as paid"}
                          className={`p-2 rounded-lg border transition-all cursor-pointer ${
                            isPaid
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/30'
                              : 'bg-white/5 hover:bg-emerald-500/20 border-white/10 hover:border-emerald-500/30 text-zinc-400 hover:text-emerald-300'
                          }`}
                        >
                          {isPaid ? <CheckSquare size={16} /> : <Square size={16} />}
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteBill(bill.id)}
                          title="Delete bill"
                          className="p-2 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/30 text-zinc-500 hover:text-rose-400 transition-all cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Active Recurring Subscriptions */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                Active Subscriptions ({billsTelemetry.subscriptions.length})
              </h4>
              <span className="text-xs font-mono text-cyan-400">
                {subCycle === 'month' ? formatCurrency(billsTelemetry.totalMonthlySubs) + '/mo' : formatCurrency(billsTelemetry.totalYearlySubs) + '/yr'}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {billsTelemetry.subscriptions.length === 0 ? (
                <div className="p-8 rounded-2xl bg-zinc-900/30 border border-white/5 text-center text-zinc-500 text-xs">
                  No active subscriptions tracked.
                </div>
              ) : (
                billsTelemetry.subscriptions.map((sub: any) => (
                <div
                  key={sub.id}
                  className="p-3.5 rounded-xl bg-zinc-900/50 hover:bg-zinc-900/80 border border-white/10 hover:border-cyan-500/30 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0 font-bold text-xs">
                      {sub.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h5 className="text-sm font-semibold text-white truncate">{sub.name}</h5>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                          {sub.status || 'Active'}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {subCycle === 'month' ? 'Renews monthly' : 'Renews annually'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right">
                      <span className="text-sm font-bold font-mono text-cyan-400">
                        {subCycle === 'month' ? formatCurrency(sub.cost) : formatCurrency(sub.cost * 12)}
                      </span>
                      <span className="text-[10px] text-zinc-500 block font-mono">
                        {subCycle === 'month' ? '/ month' : '/ year'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteSubscription(sub.id)}
                      title="Remove subscription"
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/30 text-zinc-500 hover:text-rose-400 transition-all cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                ))
              )}

              {/* Subscriptions Tip / Annualized Overview */}
              <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-white/5 text-xs flex items-start gap-2.5 mt-1">
                <Info size={16} className="text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-zinc-200 block">Annualized Commitment</span>
                  <p className="text-zinc-400 text-[11px] mt-0.5 leading-relaxed">
                    Recurring services total <strong className="text-cyan-300 font-mono">{formatCurrency(billsTelemetry.totalYearlySubs)}/year</strong>. Tracking them in one view keeps you aware of auto-renewals before they trigger.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6. MODAL: JSON SYNC & EXPORT */}
      <AnimatePresence>
        {isJsonModalOpen && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[var(--card-surface)] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <FileCode size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Wealth Data Source Sync</h3>
                    <p className="text-xs text-zinc-400 font-mono mt-0.5">Target: data/wealth.json • Single File Architecture</p>
                  </div>
                </div>
                <button 
                  aria-label="Close dialog"
                  onClick={() => setIsJsonModalOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* 6-Month Rolling Window Status & Policy Banner */}
              <div className="p-4 rounded-2xl bg-zinc-900/80 border border-emerald-500/30 mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                      Strict 6-Month Rolling Window Enforced
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 mt-1">
                    Active Window: <strong className="text-white font-mono">{data.activeWindow?.startMonth || 'Apr'} – {data.activeWindow?.endMonth || 'Sep'}</strong> ({data.incomeVsExpenses?.length || 6} Months)
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    When Month 7 starts, Month 1 is dropped and will not be fetched in the generated JSON.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAdvanceMonth}
                  className="px-3 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer shrink-0"
                  title="Simulate Month 7 start: drops Month 1 and keeps exactly 6 months"
                >
                  <RefreshCw size={13} className="text-emerald-400" />
                  <span>Start Month 7 (+1 Mo)</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <button 
                  onClick={handleGenerateSixMonthJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  {isCopied ? <Check size={14} strokeWidth={2.8} /> : <Sparkles size={14} />}
                  {isCopied ? 'COPIED TO CLIPBOARD' : 'GENERATE 6M JSON'}
                </button>

                <button 
                  onClick={handleDownloadJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10 cursor-pointer"
                >
                  <Download size={14} />
                  DOWNLOAD FILE
                </button>

                <label className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10 cursor-pointer">
                  <Upload size={14} />
                  IMPORT FILE
                  <input 
                    type="file" 
                    accept=".json" 
                    onChange={handleImportJson} 
                    className="hidden" 
                  />
                </label>

                <button 
                  onClick={handleResetToDefault}
                  className="flex items-center gap-2 px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-xl text-xs font-semibold transition-all border border-rose-500/30 ml-auto cursor-pointer"
                  title="Reset to default 6-month baseline (Apr - Sep)"
                >
                  <RotateCcw size={14} />
                  RESET BASELINE
                </button>
              </div>

              <pre className="w-full bg-zinc-950/90 text-emerald-300 font-mono text-xs rounded-2xl p-5 overflow-x-auto max-h-[320px] border border-white/10 leading-relaxed shadow-inner">
                {JSON.stringify(enforceSixMonthWindow(data), null, 2)}
              </pre>

              <div className="flex items-center justify-between text-zinc-400 text-xs mt-4">
                <p>All changes persist in browser local storage and can be committed to GitHub.</p>
                <a
                  href="https://github.com/atharvahadke/Life-OS/edit/main/data/wealth.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1"
                >
                  <Github size={13} />
                  <span>Edit on GitHub</span>
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 8. MODAL: EDIT METRIC */}
      <AnimatePresence>
        {editingMetric && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[var(--card-surface)] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <Edit2 size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Edit {editingMetric.label}</h3>
                    <p className="text-xs text-zinc-400">Update current value</p>
                  </div>
                </div>
                <button 
                  aria-label="Close dialog"
                  onClick={() => setEditingMetric(null)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveMetric} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={editMetricInput}
                    onChange={(e) => setEditMetricInput(e.target.value)}
                    placeholder="Enter amount"
                    autoFocus
                    required
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setEditingMetric(null)}
                    className="px-4 py-2.5 rounded-xl border border-white/10 text-zinc-300 text-xs font-medium hover:bg-white/5 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5"
                  >
                    <Check size={15} />
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 9. MODAL: ADD TRANSACTION (FIXED DATA ENTRY & MULTI-CARD ENGINE) */}
      <AnimatePresence>
        {isAddTxModalOpen && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[var(--card-surface)] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    newTxType === 'income' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                  }`}>
                    {newTxType === 'income' ? <ArrowDown size={20} /> : <ArrowUp size={20} />}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Add Transaction</h3>
                    <p className="text-xs text-zinc-400">Updates Net Worth, Cash Flow & Breakdown</p>
                  </div>
                </div>
                <button 
                  aria-label="Close dialog"
                  onClick={() => setIsAddTxModalOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddTransaction} className="flex flex-col gap-4">
                {/* Type Selection: Expense or Income */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Transaction Type
                  </label>
                  <div className="grid grid-cols-2 gap-2 bg-zinc-900/90 p-1 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setNewTxType('expense')}
                      className={`py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                        newTxType === 'expense'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <ArrowUp size={14} />
                      <span>Expense</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewTxType('income')}
                      className={`py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                        newTxType === 'income'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <ArrowDown size={14} />
                      <span>Income</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Title / Description
                  </label>
                  <input
                    type="text"
                    value={newTxTitle}
                    onChange={(e) => setNewTxTitle(e.target.value)}
                    placeholder={newTxType === 'income' ? "e.g. Salary, Client payment, Freelance" : "e.g. Groceries, Dinner, Fuel, Amazon"}
                    required
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="1"
                    value={newTxAmount}
                    onChange={(e) => setNewTxAmount(e.target.value)}
                    placeholder="e.g. 1500"
                    required
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                {newTxType === 'expense' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Category
                    </label>
                    <select
                      value={newTxCategory}
                      onChange={(e) => setNewTxCategory(e.target.value)}
                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value="Food">Food</option>
                      <option value="Shopping">Shopping</option>
                      <option value="Entertainment">Entertainment</option>
                      <option value="Transport">Transport</option>
                      <option value="Education">Education</option>
                      <option value="Bills">Bills</option>
                      <option value="Health">Health</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                )}

                {newTxType === 'income' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Source / Category
                    </label>
                    <select
                      value={newTxCategory}
                      onChange={(e) => setNewTxCategory(e.target.value)}
                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value="Salary">Salary</option>
                      <option value="Freelance">Freelance</option>
                      <option value="Investments">Investments</option>
                      <option value="Pocket Money">Pocket Money</option>
                      <option value="Bonus">Bonus</option>
                      <option value="Other Income">Other Income</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    value={newTxDate}
                    onChange={(e) => setNewTxDate(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddTxModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-white/10 text-zinc-300 text-xs font-medium hover:bg-white/5 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`px-5 py-2.5 font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 ${
                      newTxType === 'income'
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                        : 'bg-rose-500 hover:bg-rose-400 text-white'
                    }`}
                  >
                    <Plus size={15} />
                    <span>Add {newTxType === 'income' ? 'Income' : 'Expense'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 9. MODAL: ADD BILL / SUBSCRIPTION */}
      <AnimatePresence>
        {isAddBillModalOpen && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[var(--card-surface)] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Add Scheduled Payment</h3>
                    <p className="text-xs text-zinc-400 mt-0.5">Track upcoming bills or recurring services</p>
                  </div>
                </div>
                <button
                  aria-label="Close dialog"
                  onClick={() => setIsAddBillModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddBillOrSub} className="flex flex-col gap-4">
                {/* Type Selector: Bill vs Subscription */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Obligation Type
                  </label>
                  <div className="grid grid-cols-2 gap-2 bg-zinc-900/90 p-1 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setNewBillType('bill')}
                      className={`py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        newBillType === 'bill'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Clock size={14} />
                      <span>Upcoming Bill</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewBillType('subscription')}
                      className={`py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        newBillType === 'subscription'
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <CreditCard size={14} />
                      <span>Subscription</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    {newBillType === 'bill' ? 'Bill / Obligation Name' : 'Service / App Name'}
                  </label>
                  <input
                    type="text"
                    value={newBillTitle}
                    onChange={(e) => setNewBillTitle(e.target.value)}
                    placeholder={newBillType === 'bill' ? "e.g. Electricity Bill, WiFi, Tuition Fee" : "e.g. YouTube Premium, GitHub, Gym"}
                    required
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="1"
                    value={newBillAmount}
                    onChange={(e) => setNewBillAmount(e.target.value)}
                    placeholder="e.g. 799"
                    required
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                {newBillType === 'bill' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        Due Day & Month
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={newBillDay}
                          onChange={(e) => setNewBillDay(e.target.value)}
                          placeholder="Day (e.g. 25)"
                          className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 font-mono"
                        />
                        <select
                          value={newBillMonth}
                          onChange={(e) => setNewBillMonth(e.target.value)}
                          className="w-full bg-zinc-900 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                        >
                          <option value="Jan">Jan</option>
                          <option value="Feb">Feb</option>
                          <option value="Mar">Mar</option>
                          <option value="Apr">Apr</option>
                          <option value="May">May</option>
                          <option value="Jun">Jun</option>
                          <option value="Jul">Jul</option>
                          <option value="Aug">Aug</option>
                          <option value="Sep">Sep</option>
                          <option value="Oct">Oct</option>
                          <option value="Nov">Nov</option>
                          <option value="Dec">Dec</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        Due In (Days)
                      </label>
                      <input
                        type="text"
                        value={newBillDaysLeft}
                        onChange={(e) => setNewBillDaysLeft(e.target.value)}
                        placeholder="e.g. 5"
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 font-mono"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddBillModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-white/10 text-zinc-300 text-xs font-medium hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-black cursor-pointer"
                  >
                    <Plus size={15} />
                    <span>Add {newBillType === 'bill' ? 'Bill' : 'Subscription'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
