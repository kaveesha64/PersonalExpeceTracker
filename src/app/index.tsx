
import React, { useState, useCallback, useEffect } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  Alert,
  StatusBar,
  SafeAreaView,
} from 'react-native';

import { useSQLiteContext } from 'expo-sqlite';

import {
  Expense,
  addExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
  getTotalSpend,
} from '../db/database';

const CATEGORIES = ['Food', 'Transport', 'Bills', 'Other'];

const FILTER_OPTIONS = ['All', ...CATEGORIES];

export default function Index() {

  const db = useSQLiteContext();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [totalSpend, setTotalSpend] = useState(0);

  // Load database data

  const loadData = useCallback(async () => {

    try {
      const data = await getExpenses(db);
      setExpenses(data);

      const total = await getTotalSpend(db);
      setTotalSpend(total);

    } catch (error) {
      console.log('Loading error:', error);
    }

  }, [db]);

  useEffect(() => {
    loadData();
  }, [loadData]);


  // Reset form

  const resetForm = () => {
    setTitle('');
    setAmount('');
    setCategory('Food');
    setEditingId(null);
  };


  // Add or Update expense

  const handleSave = async () => {

    if (!title.trim()) {
      Alert.alert('Validation', 'Please enter expense title.');
      return;
    }

    if (!amount.trim()) {
      Alert.alert('Validation', 'Please enter amount.');
      return;
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      Alert.alert('Validation', 'Please enter a valid amount.');
      return;
    }

    try {

      if (editingId !== null) {

        await updateExpense(
          db,
          title.trim(),
          numericAmount,
          category,
          editingId
        );

        Alert.alert('Success', 'Expense updated successfully!');

      } else {

        await addExpense(
          db,
          title.trim(),
          numericAmount,
          category
        );

        Alert.alert('Success', 'Expense added successfully!');

      }

      resetForm();
      await loadData();

    } catch (error) {
      Alert.alert('Error', 'Unable to save expense.');
    }

  };


  // Edit expense

  const handleEdit = (item: Expense) => {

    setTitle(item.title);
    setAmount(item.amount.toString());
    setCategory(item.category);
    setEditingId(item.id);

  };


  // Delete expense

  const handleDelete = (id: number) => {

    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',

          onPress: async () => {

            try {

              await deleteExpense(db, id);

              if (editingId === id) {
                resetForm();
              }

              await loadData();

            } catch (error) {
              Alert.alert('Error', 'Unable to delete expense.');
            }

          },
        },
      ]
    );

  };


  // Search and filter

  const filteredExpenses = expenses.filter((item) => {

    const matchesSearch = item.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedFilter === 'All' ||
      item.category === selectedFilter;

    return matchesSearch && matchesCategory;

  });


  // Calculate total for selected category

  const categoryTotal = expenses
    .filter((item) =>
      selectedFilter === 'All' ||
      item.category === selectedFilter
    )
    .reduce((sum, item) => sum + item.amount, 0);


  // Expense card

  const renderItem = ({ item }: { item: Expense }) => (

    <TouchableOpacity
      style={[
        styles.expenseCard,
        editingId === item.id && styles.editingCard,
      ]}
      onPress={() => handleEdit(item)}
      activeOpacity={0.7}
    >

      <View style={styles.cardLeft}>

        <Text style={styles.expenseTitle}>
          {item.title}
        </Text>

        <Text style={styles.expenseCategory}>
          {item.category} • {item.date}
        </Text>

      </View>

      <View style={styles.cardRight}>

        <Text style={styles.expenseAmount}>
          Rs. {item.amount.toFixed(2)}
        </Text>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDelete(item.id)}
        >
          <Text style={styles.deleteText}>
            Delete
          </Text>
        </TouchableOpacity>

      </View>

    </TouchableOpacity>

  );


  return (

    <SafeAreaView style={styles.safeArea}>

      <StatusBar
        backgroundColor="#FFFFFF"
        barStyle="dark-content"
      />

      <View style={styles.container}>

        {/* HEADER */}

        <View style={styles.header}>

          <Text style={styles.headerTitle}>
            Expense Tracker
          </Text>

        </View>


        {/* TOTAL SPEND CARD */}

        <View style={styles.summaryCard}>

          <Text style={styles.summaryLabel}>
            {selectedFilter === 'All'
              ? 'Total Spent'
              : `${selectedFilter} Total`}
          </Text>

          <Text style={styles.summaryAmount}>
            Rs. {categoryTotal.toFixed(2)}
          </Text>

          <Text style={styles.summaryDescription}>
            {expenses.length} expenses recorded
          </Text>

        </View>


        {/* EXPENSE FORM */}

        <View style={styles.formContainer}>

          <Text style={styles.sectionTitle}>
            {editingId !== null ? 'Edit Expense' : 'New Expense'}
          </Text>


          {/* TITLE INPUT */}

          <TextInput
            style={styles.input}
            placeholder="Expense title (Lunch)"
            placeholderTextColor="#999999"
            value={title}
            onChangeText={setTitle}
          />


          {/* AMOUNT INPUT */}

          <TextInput
            style={styles.input}
            placeholder="Amount (450)"
            placeholderTextColor="#999999"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />


          {/* CATEGORY SELECTION */}

          <Text style={styles.categoryLabel}>
            Select Category
          </Text>

          <View style={styles.categoryContainer}>

            {CATEGORIES.map((cat) => (

              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryButton,
                  category === cat && styles.categoryActive,
                ]}
                onPress={() => setCategory(cat)}
              >

                <Text
                  style={[
                    styles.categoryText,
                    category === cat && styles.categoryTextActive,
                  ]}
                >
                  {cat}
                </Text>

              </TouchableOpacity>

            ))}

          </View>


          {/* ADD / UPDATE BUTTON */}

          <View style={styles.buttonRow}>

            <TouchableOpacity
              style={[
                styles.addButton,
                editingId !== null && styles.updateButton,
              ]}
              onPress={handleSave}
            >

              <Text style={styles.addButtonText}>
                {editingId !== null
                  ? 'Update Expense'
                  : '+ Add Expense'}
              </Text>

            </TouchableOpacity>


            {editingId !== null && (

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={resetForm}
              >

                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>

              </TouchableOpacity>

            )}

          </View>

        </View>


        {/* SEARCH */}

        <TextInput
          style={styles.searchInput}
          placeholder="Search expenses by title..."
          placeholderTextColor="#999999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />


        {/* CATEGORY FILTER */}

        <View style={styles.filterContainer}>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
          >

            {FILTER_OPTIONS.map((filter) => (

              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterButton,
                  selectedFilter === filter &&
                    styles.filterActive,
                ]}
                onPress={() => setSelectedFilter(filter)}
              >

                <Text
                  style={[
                    styles.filterText,
                    selectedFilter === filter &&
                      styles.filterTextActive,
                  ]}
                >
                  {filter}
                </Text>

              </TouchableOpacity>

            ))}

          </ScrollView>

        </View>


        {/* EXPENSE LIST */}

        <FlatList
          style={styles.expenseList}
          data={filteredExpenses}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No expenses found.
            </Text>
          }
        />

      </View>

    </SafeAreaView>

  );

}


// ====================================
// STYLES
// ====================================

const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
    backgroundColor: '#F5F6FA',
  },

  container: {
    flex: 1,
    width: '100%',
    backgroundColor: '#F5F6FA',
    paddingHorizontal: 18,
    paddingTop: 12,
  },


  // HEADER

  header: {
    width: '100%',
    minHeight: 55,
    justifyContent: 'center',
    marginBottom: 14,
  },

  headerTitle: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#202B40',
  },


  // SUMMARY

  summaryCard: {
    width: '100%',
    backgroundColor: '#202B40',
    padding: 22,
    borderRadius: 14,
    marginBottom: 18,
  },

  summaryLabel: {
    fontSize: 15,
    color: '#C5D0E0',
    marginBottom: 8,
  },

  summaryAmount: {
    fontSize: 29,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  summaryDescription: {
    fontSize: 12,
    color: '#C5D0E0',
    marginTop: 8,
  },


  // FORM

  formContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 16,
    marginBottom: 15,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#202B40',
    marginBottom: 13,
  },

  input: {
    width: '100%',
    height: 49,
    borderWidth: 1,
    borderColor: '#DDE2EA',
    borderRadius: 9,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#202B40',
    backgroundColor: '#FFFFFF',
    marginBottom: 11,
  },


  // CATEGORY

  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#526174',
    marginBottom: 10,
  },

  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 15,
  },

  categoryButton: {
    backgroundColor: '#E8EDF4',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },

  categoryActive: {
    backgroundColor: '#2864E8',
  },

  categoryText: {
    fontSize: 13,
    color: '#526174',
    fontWeight: '500',
  },

  categoryTextActive: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },


  // FORM BUTTONS

  buttonRow: {
    flexDirection: 'row',
    gap: 9,
  },

  addButton: {
    flex: 1,
    height: 49,
    backgroundColor: '#2864E8',
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },

  updateButton: {
    backgroundColor: '#059669',
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  cancelButton: {
    paddingHorizontal: 17,
    backgroundColor: '#E5E7EB',
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },

  cancelButtonText: {
    fontSize: 13,
    color: '#263449',
    fontWeight: '600',
  },


  // SEARCH

  searchInput: {
    width: '100%',
    height: 49,
    backgroundColor: '#FFFFFF',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#DDE2EA',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#202B40',
    marginBottom: 13,
  },


  // FILTER

  filterContainer: {
    width: '100%',
    marginBottom: 14,
  },

  filterButton: {
    backgroundColor: '#E8EDF4',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    marginRight: 8,
  },

  filterActive: {
    backgroundColor: '#202B40',
  },

  filterText: {
    fontSize: 13,
    color: '#526174',
    fontWeight: '500',
  },

  filterTextActive: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },


  // EXPENSE LIST

  expenseList: {
    flex: 1,
    width: '100%',
  },

  listContent: {
    flexGrow: 1,
    paddingBottom: 25,
  },

  emptyText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 25,
  },


  // EXPENSE CARD

  expenseCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 17,
    marginBottom: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    elevation: 1,
  },

  editingCard: {
    backgroundColor: '#E8F7F1',
    borderColor: '#059669',
  },

  cardLeft: {
    flex: 1,
  },

  cardRight: {
    alignItems: 'flex-end',
  },

  expenseTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#263449',
  },

  expenseCategory: {
    fontSize: 12,
    color: '#929BA8',
    marginTop: 6,
  },

  expenseAmount: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#263449',
  },

  deleteButton: {
    paddingVertical: 5,
  },

  deleteText: {
    fontSize: 12,
    color: '#E57373',
    fontWeight: '600',
  },

});
