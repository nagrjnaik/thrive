import {
  BarChart3,
  BellRing,
  Check,
  Pencil,
  PiggyBank,
  Plus,
  Receipt,
  Tag,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddExpenseModal } from '@/components/AddExpenseModal';
import { useConfirm } from '@/components/ConfirmDialog';
import { ExpenseHistoryCard } from '@/components/ExpenseHistoryCard';
import { GlassBackdrop, GlassCard, GlassSegmentedControl } from '@/components/glass/GlassPrimitives';
import { FloatingGlassToast } from '@/components/MilestoneBanner';
import { MonthlyIncomeCard } from '@/components/MonthlyIncomeCard';
import { RecurringBillModal } from '@/components/RecurringBillModal';
import { SavingsGoalsCard } from '@/components/SavingsGoalsCard';
import { WeeklyBudgetCard } from '@/components/WeeklyBudgetCard';
import { YearlySpendReportModal } from '@/components/YearlySpendReportModal';
import { sanitizeDecimalInput, useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import { useResponsiveLayout } from '@/theme/responsive';
import {
  computeMonthlyBreakdown,
  formatMoney,
  formatMonthLabel,
  getDayOfMonth,
  getMonthKey,
  shiftMonthKey,
} from '@/theme/financeHelpers';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { ExpenseCategory, ExpenseEntry, ExpenseKind, PaymentMethod, RecurringBillTemplate } from '@/types/system';

type SpendTab = 'overview' | 'spends' | 'bills' | 'wealth';

export default function ExpensesScreen() {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const {
    theme,
    isHydrated,
    todayKey,
    expenseData,
    lastFeedback,
    logExpenseEntry,
    updateExpenseEntry,
    deleteExpenseEntry,
    toggleRolloverWeeklyBudget,
    saveSavingsGoal,
    contributeToSavingsGoal,
    deleteSavingsGoal,
    setWeeklyBudget,
    confirmMonthlyIncome,
    dismissMonthlyIncomeReminder,
    saveRecurringBill,
    deleteRecurringBill,
    markRecurringBillPaid,
    unmarkRecurringBillPaid,
    cycleCurrencySymbol,
  } = useSystemStore();

  const currentMonthKey = getMonthKey(todayKey);
  const { confirm } = useConfirm();
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);
  const [activeTab, setActiveTab] = useState<SpendTab>('spends');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ExpenseEntry | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'ALL'>('ALL');

  // Edit income modal
  const [incomeModalVisible, setIncomeModalVisible] = useState(false);
  const [incomeInput, setIncomeInput] = useState('');

  // Edit weekly budget modal
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');

  // Recurring bills modal
  const [billModalVisible, setBillModalVisible] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBillTemplate | null>(null);

  // Yearly report modal
  const [yearlyVisible, setYearlyVisible] = useState(false);

  const breakdown = useMemo(
    () =>
      computeMonthlyBreakdown(
        expenseData.entries,
        selectedMonth,
        expenseData.monthlyIncomeByMonth,
      ),
    [expenseData.entries, expenseData.monthlyIncomeByMonth, selectedMonth],
  );

  const monthEntries = useMemo(
    () => expenseData.entries.filter((e) => getMonthKey(e.dateKey) === selectedMonth),
    [expenseData.entries, selectedMonth],
  );

  const isFirstOfMonth = getDayOfMonth(todayKey) === 1;
  const currentMonthHasIncome =
    (expenseData.monthlyIncomeByMonth[currentMonthKey] ?? 0) > 0;
  const showIncomeReminder =
    !currentMonthHasIncome &&
    expenseData.dismissedIncomeReminderMonth !== currentMonthKey;

  const paidBillIdsThisMonth = useMemo(() => {
    const set = new Set<string>();
    for (const e of monthEntries) {
      if (e.kind === 'bill' && e.recurringBillId) set.add(e.recurringBillId);
    }
    return set;
  }, [monthEntries]);

  const availableCategories = useMemo(() => {
    const base =
      activeTab === 'spends'
        ? monthEntries.filter((e) => e.kind === 'expense')
        : activeTab === 'bills'
          ? monthEntries.filter((e) => e.kind === 'bill')
          : activeTab === 'wealth'
            ? monthEntries.filter((e) => e.kind === 'investment' || e.kind === 'savings')
            : monthEntries;
    const set = new Set<ExpenseCategory>();
    for (const e of base) set.add(e.category);
    return Array.from(set);
  }, [activeTab, monthEntries]);

  // Moved ABOVE early return to satisfy React Rules of Hooks (fixes crash on hydration)
  const filteredEntries = useMemo(() => {
    let list = monthEntries;
    if (activeTab === 'spends') list = list.filter((e) => e.kind === 'expense');
    else if (activeTab === 'bills') list = list.filter((e) => e.kind === 'bill');
    else if (activeTab === 'wealth') {
      list = list.filter((e) => e.kind === 'investment' || e.kind === 'savings');
    }
    if (selectedCategory !== 'ALL') {
      list = list.filter((e) => e.category === selectedCategory);
    }
    return list;
  }, [activeTab, monthEntries, selectedCategory]);

  if (!isHydrated) {
    return (
      <GlassBackdrop>
        <SafeAreaView style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={theme.cyan} />
        </SafeAreaView>
      </GlassBackdrop>
    );
  }

  const openIncomeEditor = (monthTarget: string) => {
    const existing =
      expenseData.monthlyIncomeByMonth[monthTarget] ||
      expenseData.monthlyIncome ||
      0;
    setSelectedMonth(monthTarget);
    setIncomeInput(existing > 0 ? String(existing) : '');
    setIncomeModalVisible(true);
  };

  const handleSaveIncome = () => {
    const val = Number(incomeInput.replace(/[^0-9.]/g, '')) || 0;
    confirmMonthlyIncome(selectedMonth, val);
    setIncomeModalVisible(false);
  };

  const openBudgetEditor = () => {
    setBudgetInput(String(expenseData.weeklyBudget));
    setBudgetModalVisible(true);
  };

  const handleSaveBudget = () => {
    const val = Number(budgetInput.replace(/[^0-9.]/g, '')) || 0;
    if (val >= 100) setWeeklyBudget(val);
    setBudgetModalVisible(false);
  };

  const handleQuickDeduct = (amount: number) => {
    logExpenseEntry({
      title: 'Quick spend',
      amount,
      kind: 'expense',
      category: 'Other',
      dateKey: todayKey,
    });
  };

  const defaultModalKind: ExpenseKind =
    activeTab === 'bills'
      ? 'bill'
      : activeTab === 'wealth'
        ? 'investment'
        : 'expense';

  const selectedYear = Number(selectedMonth.slice(0, 4)) || new Date().getFullYear();

  return (
    <GlassBackdrop>
      <SafeAreaView style={styles.flex} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              maxWidth: contentMaxWidth,
              width: '100%',
              alignSelf: 'center',
              paddingBottom:
                keyboardHeight > 0
                  ? keyboardHeight + 24
                  : Math.max(122, insets.bottom + 114) + 60,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Header */}
          <View style={styles.topHeader}>
            <View>
              <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
                FINANCE
              </Text>
              <View style={styles.brandRow}>
                <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
                  Spend
                </Text>
                <View style={[styles.brandDot, { backgroundColor: theme.cyan }]} />
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                onPress={() => setYearlyVisible(true)}
                style={[
                  styles.yearlyPill,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
                hitSlop={6}
              >
                <BarChart3 size={14} color={theme.cyan} />
                <Text style={[styles.yearlyPillTxt, { color: theme.textPrimary }]}>
                  {selectedYear}
                </Text>
              </Pressable>
              <Pressable
                onPress={cycleCurrencySymbol}
                style={[
                  styles.currencyPill,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
                hitSlop={6}
              >
                <Text style={[styles.currencyText, { color: theme.amber }]}>
                  {expenseData.currencySymbol}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* 1st-of-the-Month Income Reminder Banner */}
          {showIncomeReminder ? (
            <View
              style={[
                styles.reminderCard,
                { backgroundColor: theme.cyanSoft, borderColor: theme.borderStrong },
              ]}
            >
              <View style={styles.reminderHead}>
                <View style={styles.reminderTitleWrap}>
                  <BellRing size={15} color={theme.cyan} />
                  <Text style={[styles.reminderTitle, { color: theme.textPrimary }]}>
                    {isFirstOfMonth
                      ? `It’s the 1st — log ${formatMonthLabel(currentMonthKey)} income`
                      : `Log ${formatMonthLabel(currentMonthKey)} income`}
                  </Text>
                </View>
                <Pressable
                  onPress={() => dismissMonthlyIncomeReminder(currentMonthKey)}
                  hitSlop={8}
                >
                  <X size={15} color={theme.textMuted} />
                </Pressable>
              </View>
              <Text style={[styles.reminderSub, { color: theme.textSecondary }]}>
                Track how spends, bills, investments & savings eat from your monthly income.
              </Text>
              <View style={styles.reminderBtns}>
                {expenseData.monthlyIncome > 0 ? (
                  <Pressable
                    onPress={() =>
                      confirmMonthlyIncome(currentMonthKey, expenseData.monthlyIncome)
                    }
                    style={[styles.reminderPrimary, { backgroundColor: theme.cyan }]}
                  >
                    <Check size={14} color={theme.onPrimary} strokeWidth={2.6} />
                    <Text style={[styles.reminderPrimaryTxt, { color: theme.onPrimary }]}>
                      Confirm {formatMoney(expenseData.monthlyIncome, expenseData.currencySymbol)}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => openIncomeEditor(currentMonthKey)}
                  style={[
                    expenseData.monthlyIncome > 0
                      ? styles.reminderSecondary
                      : styles.reminderPrimary,
                    {
                      backgroundColor:
                        expenseData.monthlyIncome > 0 ? theme.card : theme.cyan,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.reminderPrimaryTxt,
                      {
                        color:
                          expenseData.monthlyIncome > 0
                            ? theme.textPrimary
                            : theme.onPrimary,
                      },
                    ]}
                  >
                    {expenseData.monthlyIncome > 0 ? 'Change' : 'Set income'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* 4-Way Sliding iOS Glass Section Switcher */}
          <GlassSegmentedControl
            value={activeTab}
            onChange={setActiveTab}
            style={{ marginBottom: 14 }}
            options={[
              { key: 'spends', label: 'Weekly' },
              { key: 'overview', label: 'Month' },
              { key: 'bills', label: 'Bills' },
              { key: 'wealth', label: 'Wealth' },
            ]}
          />

          {/* Tab Content */}
          {activeTab === 'overview' ? (
            <>
              <MonthlyIncomeCard
                monthKey={selectedMonth}
                currencySymbol={expenseData.currencySymbol}
                breakdown={breakdown}
                onShiftMonth={(delta) => setSelectedMonth((m) => shiftMonthKey(m, delta))}
                onEditIncome={() => openIncomeEditor(selectedMonth)}
              />
              <WeeklyBudgetCard
                entries={expenseData.entries}
                weeklyBudget={expenseData.weeklyBudget}
                rolloverEnabled={Boolean(expenseData.rolloverWeeklyBudget)}
                currencySymbol={expenseData.currencySymbol}
                todayKey={todayKey}
                weekStartsOn={expenseData.weekStartsOn}
                onEditBudget={openBudgetEditor}
                onToggleRollover={toggleRolloverWeeklyBudget}
                onQuickDeduct={handleQuickDeduct}
              />
            </>
          ) : null}

          {activeTab === 'spends' ? (
            <WeeklyBudgetCard
              entries={expenseData.entries}
              weeklyBudget={expenseData.weeklyBudget}
              rolloverEnabled={Boolean(expenseData.rolloverWeeklyBudget)}
              currencySymbol={expenseData.currencySymbol}
              todayKey={todayKey}
              weekStartsOn={expenseData.weekStartsOn}
              onEditBudget={openBudgetEditor}
              onToggleRollover={toggleRolloverWeeklyBudget}
              onQuickDeduct={handleQuickDeduct}
            />
          ) : null}

          {activeTab === 'bills' ? (
            <View style={styles.section}>
              <View style={styles.sectionHeadRow}>
                <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                  Recurring bills · {formatMoney(breakdown.bills, expenseData.currencySymbol)} paid
                </Text>
                <Pressable
                  onPress={() => {
                    setEditingBill(null);
                    setBillModalVisible(true);
                  }}
                  style={[styles.miniAddBtn, { backgroundColor: theme.amberSoft }]}
                >
                  <Plus size={12} color={theme.amber} strokeWidth={2.6} />
                  <Text style={[styles.miniAddText, { color: theme.amber }]}>
                    Add bill
                  </Text>
                </Pressable>
              </View>

              {expenseData.recurringBills.length > 0 ? (
                expenseData.recurringBills.map((bill) => {
                  const isPaid = paidBillIdsThisMonth.has(bill.id);
                  return (
                    <View
                      key={bill.id}
                      style={[
                        styles.billCard,
                        {
                          backgroundColor: theme.card,
                          borderColor: isPaid ? theme.borderEmerald : theme.border,
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.billName, { color: theme.textPrimary }]}>
                          {bill.name}
                        </Text>
                        <View style={styles.billMeta}>
                          <View style={[styles.tagChip, { backgroundColor: theme.amberSoft }]}>
                            <Tag size={9} color={theme.amber} />
                            <Text style={[styles.tagChipText, { color: theme.amber }]}>
                              {bill.tag}
                            </Text>
                          </View>
                          <Text style={[styles.dueTxt, { color: theme.textMuted }]}>
                            Due day {bill.dueDay} · {formatMoney(bill.amount, expenseData.currencySymbol)}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.billRight}>
                        {isPaid ? (
                          <Pressable
                            onPress={() =>
                              confirm({
                                title: 'Unmark bill as paid?',
                                message: `Remove the ${formatMonthLabel(selectedMonth)} payment entry for "${bill.name}"?`,
                                confirmText: 'Unmark',
                                tone: 'warning',
                                onConfirm: () => unmarkRecurringBillPaid(bill.id, selectedMonth),
                              })
                            }
                            style={[styles.paidBadge, { backgroundColor: theme.emeraldSoft }]}
                          >
                            <Check size={12} color={theme.emerald} strokeWidth={2.8} />
                            <Text style={[styles.paidTxt, { color: theme.emerald }]}>Paid</Text>
                          </Pressable>
                        ) : (
                          <Pressable
                            onPress={() => markRecurringBillPaid(bill, todayKey)}
                            style={[styles.payBtn, { backgroundColor: theme.cyan }]}
                          >
                            <Text style={[styles.payBtnTxt, { color: theme.onPrimary }]}>
                              Pay
                            </Text>
                          </Pressable>
                        )}
                        <Pressable
                          onPress={() => {
                            setEditingBill(bill);
                            setBillModalVisible(true);
                          }}
                          hitSlop={6}
                          style={{ padding: 4 }}
                        >
                          <Pencil size={13} color={theme.textMuted} />
                        </Pressable>
                        <Pressable
                          onPress={() =>
                            confirm({
                              title: 'Delete bill?',
                              message: `Remove recurring bill "${bill.name}" (${formatMoney(bill.amount, expenseData.currencySymbol)})?`,
                              confirmText: 'Delete',
                              cancelText: 'Cancel',
                              tone: 'destructive',
                              onConfirm: () => deleteRecurringBill(bill.id),
                            })
                          }
                          hitSlop={6}
                          style={{ padding: 4 }}
                        >
                          <Trash2 size={13} color={theme.textMuted} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })
              ) : (
                <View
                  style={[
                    styles.emptyCard,
                    { backgroundColor: theme.card, borderColor: theme.border, marginBottom: 14 },
                  ]}
                >
                  <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                    No recurring bills saved
                  </Text>
                  <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                    Save bills like Rent, Wi-Fi, or Subscriptions with a custom tag to mark them paid in 1 tap.
                  </Text>
                </View>
              )}
            </View>
          ) : null}

          {activeTab === 'wealth' ? (
            <View style={styles.wealthRow}>
              <View
                style={[
                  styles.wealthCard,
                  { backgroundColor: theme.glassFillStrong, borderColor: theme.glassBorder },
                ]}
              >
                <TrendingUp size={17} color={theme.cyan} />
                <Text style={[styles.wealthVal, { color: theme.textPrimary }]}>
                  {formatMoney(breakdown.investments, expenseData.currencySymbol)}
                </Text>
                <Text style={[styles.wealthLbl, { color: theme.textSecondary }]}>
                  Invested this month
                </Text>
              </View>

              <View
                style={[
                  styles.wealthCard,
                  { backgroundColor: theme.card, borderColor: theme.borderEmerald },
                ]}
              >
                <PiggyBank size={17} color={theme.emerald} />
                <Text style={[styles.wealthVal, { color: theme.textPrimary }]}>
                  {formatMoney(breakdown.savings, expenseData.currencySymbol)}
                </Text>
                <Text style={[styles.wealthLbl, { color: theme.textSecondary }]}>
                  Saved this month
                </Text>
              </View>
            </View>
          ) : null}

          {activeTab === 'wealth' ? (
            <SavingsGoalsCard
              goals={expenseData.savingsGoals ?? []}
              currencySymbol={expenseData.currencySymbol}
              onSaveGoal={saveSavingsGoal}
              onContribute={contributeToSavingsGoal}
              onDeleteGoal={deleteSavingsGoal}
            />
          ) : null}

          {/* Filtered History List */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary, marginBottom: 10 }]}>
              {activeTab === 'overview'
                ? `${formatMonthLabel(selectedMonth)} activity`
                : activeTab === 'spends'
                  ? 'Daily spend log'
                  : activeTab === 'bills'
                    ? 'Paid bills this month'
                    : 'Investments & savings log'}
            </Text>

            {availableCategories.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, paddingRight: 8, marginBottom: 10 }}
              >
                {(['ALL', ...availableCategories] as Array<ExpenseCategory | 'ALL'>).map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => {
                        triggerHaptic('tick');
                        setSelectedCategory(cat);
                      }}
                      style={{
                        paddingHorizontal: 11,
                        paddingVertical: 5.5,
                        borderRadius: SYSTEM_RADIUS.pill,
                        backgroundColor: active ? theme.cyanSoft : theme.card,
                        borderColor: active ? theme.cyan : theme.border,
                        borderWidth: 1,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontFamily: active ? FONTS.semibold : FONTS.medium,
                          color: active ? theme.cyan : theme.textSecondary,
                        }}
                      >
                        {cat === 'ALL' ? 'All' : cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            {filteredEntries.length > 0 ? (
              filteredEntries.slice(0, 40).map((entry) => (
                <ExpenseHistoryCard
                  key={entry.id}
                  entry={entry}
                  currencySymbol={expenseData.currencySymbol}
                  onEdit={(item) => {
                    triggerHaptic('tick');
                    setEditingEntry(item);
                    setAddModalVisible(true);
                  }}
                  onDelete={deleteExpenseEntry}
                />
              ))
            ) : (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                  No entries yet
                </Text>
                <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                  Tap + below to add an entry and track it against your monthly income.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>

        {lastFeedback ? (
          <FloatingGlassToast
            label={lastFeedback.label}
            tone={lastFeedback.tone}
            bottomOffset={Math.max(114, insets.bottom + 106)}
          />
        ) : null}

        {/* FAB */}
        {keyboardHeight === 0 ? (
        <Pressable
          onPress={() => {
            triggerHaptic('medium');
            setEditingEntry(null);
            setAddModalVisible(true);
          }}
          style={({ pressed }) => [
            styles.fabWrap,
            {
              bottom: Math.max(104, insets.bottom + 96),
              backgroundColor: theme.cyan,
              shadowColor: theme.cyan,
              borderColor: 'rgba(255,255,255,0.4)',
              borderWidth: 1,
            },
            pressed && { opacity: 0.9, transform: [{ scale: 0.92 }] },
          ]}
        >
          <Plus size={24} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>
        ) : null}

        {/* Modals */}
        <AddExpenseModal
          visible={addModalVisible}
          defaultKind={defaultModalKind}
          editingEntry={editingEntry}
          currencySymbol={expenseData.currencySymbol}
          onClose={() => {
            setAddModalVisible(false);
            setEditingEntry(null);
          }}
          onSubmit={(input: {
            title: string;
            amount: number;
            kind: ExpenseKind;
            category: ExpenseCategory;
            tag?: string;
            paymentMethod?: PaymentMethod;
          }, editingId?: string) => {
            if (editingId) {
              updateExpenseEntry(editingId, input);
            } else {
              logExpenseEntry(input);
            }
          }}
        />

        <RecurringBillModal
          visible={billModalVisible}
          currencySymbol={expenseData.currencySymbol}
          editingBill={editingBill}
          onClose={() => {
            setBillModalVisible(false);
            setEditingBill(null);
          }}
          onSave={saveRecurringBill}
        />

        <YearlySpendReportModal
          visible={yearlyVisible}
          initialYear={selectedYear}
          onClose={() => setYearlyVisible(false)}
        />

        {/* Monthly Income Modal */}
        <Modal
          visible={incomeModalVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setIncomeModalVisible(false)}
        >
          <Pressable
            style={[
              styles.dialogBackdrop,
              { backgroundColor: theme.overlay, paddingBottom: keyboardHeight },
            ]}
            onPress={() => setIncomeModalVisible(false)}
          >
            <Pressable
              style={[
                styles.dialogCard,
                {
                  backgroundColor: theme.glassFillStrong,
                  borderColor: theme.glassBorder,
                  elevation: 18,
                },
              ]}
            >
              <Text style={[styles.dialogTitle, { color: theme.textPrimary }]}>
                {formatMonthLabel(selectedMonth)} income
              </Text>
              <Text style={[styles.dialogSub, { color: theme.textMuted }]}>
                This total is remembered as your default monthly prompt on the 1st of every month.
              </Text>
              <TextInput
                value={incomeInput}
                onChangeText={(t) => setIncomeInput(sanitizeDecimalInput(t))}
                placeholder={`e.g., 50000`}
                placeholderTextColor={theme.textMuted}
                keyboardType="decimal-pad"
                returnKeyType="done"
                onSubmitEditing={handleSaveIncome}
                style={[
                  styles.dialogInput,
                  {
                    backgroundColor: theme.bgElevated,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  },
                ]}
              />
              <Pressable
                onPress={handleSaveIncome}
                style={[styles.dialogBtn, { backgroundColor: theme.cyan }]}
              >
                <Text style={[styles.dialogBtnTxt, { color: theme.onPrimary }]}>
                  Save monthly income
                </Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Weekly Budget Modal */}
        <Modal
          visible={budgetModalVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setBudgetModalVisible(false)}
        >
          <Pressable
            style={[
              styles.dialogBackdrop,
              { backgroundColor: theme.overlay, paddingBottom: keyboardHeight },
            ]}
            onPress={() => setBudgetModalVisible(false)}
          >
            <Pressable
              style={[
                styles.dialogCard,
                {
                  backgroundColor: theme.glassFillStrong,
                  borderColor: theme.glassBorder,
                  elevation: 18,
                },
              ]}
            >
              <Text style={[styles.dialogTitle, { color: theme.textPrimary }]}>
                Weekly spend budget
              </Text>
              <Text style={[styles.dialogSub, { color: theme.textMuted }]}>
                Set your custom allowance (e.g. {expenseData.currencySymbol}2,000). Daily spends deduct from it until the week resets.
              </Text>
              <TextInput
                value={budgetInput}
                onChangeText={(t) => setBudgetInput(sanitizeDecimalInput(t))}
                placeholder="2000"
                placeholderTextColor={theme.textMuted}
                keyboardType="decimal-pad"
                returnKeyType="done"
                onSubmitEditing={handleSaveBudget}
                style={[
                  styles.dialogInput,
                  {
                    backgroundColor: theme.bgElevated,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  },
                ]}
              />
              <Pressable
                onPress={handleSaveBudget}
                style={[styles.dialogBtn, { backgroundColor: theme.cyan }]}
              >
                <Text style={[styles.dialogBtnTxt, { color: theme.onPrimary }]}>
                  Save weekly budget
                </Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </GlassBackdrop>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loadingScreen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingHorizontal: 18, paddingTop: 12 },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  eyebrow: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.3, marginBottom: 2 },
  brandRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  screenTitle: { fontSize: 33, fontFamily: FONTS.display, letterSpacing: -1.3, lineHeight: 36 },
  brandDot: { width: 7.5, height: 7.5, borderRadius: 3.75 },
  screenSubtitle: { fontSize: 13, fontFamily: FONTS.regular, marginTop: 1 },
  currencyPill: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyText: { fontSize: 15.5, fontFamily: FONTS.extrabold },
  yearlyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
  },
  yearlyPillTxt: { fontSize: 12.5, fontFamily: FONTS.extrabold },
  reminderCard: {
    borderRadius: SYSTEM_RADIUS.lg,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  reminderHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  reminderTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  reminderTitle: { fontSize: 13.5, fontFamily: FONTS.bold, flexShrink: 1 },
  reminderSub: { fontSize: 12, fontFamily: FONTS.regular, lineHeight: 17, marginBottom: 10 },
  reminderBtns: { flexDirection: 'row', gap: 8 },
  reminderPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  reminderSecondary: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  reminderPrimaryTxt: { fontSize: 12.5, fontFamily: FONTS.bold },
  tabRow: {
    flexDirection: 'row',
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
    padding: 4,
    gap: 3,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  tabLbl: { fontSize: 11.5, fontFamily: FONTS.extrabold },
  section: { marginTop: 6, marginBottom: 10 },
  sectionHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: { fontSize: 12.5, fontFamily: FONTS.semibold },
  miniAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  miniAddText: { fontSize: 11.5, fontFamily: FONTS.bold },
  billCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SYSTEM_RADIUS.lg,
    borderWidth: 1,
    padding: 13,
    marginBottom: 9,
    gap: 8,
  },
  billName: { fontSize: 14.5, fontFamily: FONTS.semibold, marginBottom: 4 },
  billMeta: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  tagChip: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  tagChipText: { fontSize: 10, fontFamily: FONTS.bold },
  dueTxt: { fontSize: 11.5, fontFamily: FONTS.medium },
  billRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  payBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: SYSTEM_RADIUS.pill, marginRight: 2 },
  payBtnTxt: { fontSize: 11.5, fontFamily: FONTS.bold },
  paidBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 9, paddingVertical: 5, borderRadius: SYSTEM_RADIUS.pill, marginRight: 2 },
  paidTxt: { fontSize: 11, fontFamily: FONTS.bold },
  wealthRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  wealthCard: { flex: 1, borderRadius: SYSTEM_RADIUS.xl, borderWidth: 1, padding: 16, gap: 6 },
  wealthVal: { fontSize: 20, fontFamily: FONTS.extrabold },
  wealthLbl: { fontSize: 11.5, fontFamily: FONTS.medium },
  emptyCard: {
    borderRadius: SYSTEM_RADIUS.lg,
    borderWidth: 1,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 14.5, fontFamily: FONTS.semibold, marginBottom: 4 },
  emptySub: { fontSize: 12.5, fontFamily: FONTS.regular, lineHeight: 18, textAlign: 'center' },
  feedbackWrap: { position: 'absolute', left: 18, right: 90, alignItems: 'flex-start' },
  feedbackPill: { borderWidth: 1, borderRadius: SYSTEM_RADIUS.sm, paddingHorizontal: 14, paddingVertical: 10 },
  feedbackText: { fontSize: 12.5, fontFamily: FONTS.bold },
  fabWrap: {
    position: 'absolute',
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  dialogBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  dialogCard: { width: '100%', maxWidth: 340, borderRadius: 28, borderWidth: 1, padding: 22 },
  dialogTitle: { fontSize: 19, fontFamily: FONTS.extrabold, letterSpacing: -0.3, marginBottom: 4 },
  dialogSub: { fontSize: 12.5, fontFamily: FONTS.regular, lineHeight: 18, marginBottom: 14 },
  dialogInput: {
    borderRadius: SYSTEM_RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 20,
    fontFamily: FONTS.extrabold,
    marginBottom: 14,
  },
  dialogBtn: { borderRadius: SYSTEM_RADIUS.pill, paddingVertical: 14, alignItems: 'center' },
  dialogBtnTxt: { fontSize: 14, fontFamily: FONTS.extrabold },
});
