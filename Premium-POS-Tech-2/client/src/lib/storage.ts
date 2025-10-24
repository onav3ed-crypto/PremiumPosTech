// Local Storage Management System

export interface Cashier {
  id: string;
  name: string;
  pin: string;
  role: 'admin' | 'cashier';
  createdAt: string;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  lowStockThreshold: number;
  sku: string;
  supplier: string;
  taxable: boolean;
  image?: string;
  description?: string;
  archived: boolean;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  balance: number;
  points: number;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
  totalSpent: number;
  visits: number;
  lastVisit: string;
  createdAt: string;
  birthday?: string;
  notes?: string;
  tags: string[];
}

export interface OrderItem {
  id: string;
  productId: string;
  code: string;
  name: string;
  price: number;
  cost: number;
  quantity: number;
  discount: number;
  taxed: boolean;
}

export interface Order {
  id: string;
  transactionId: string;
  cashierId: string;
  cashierName: string;
  customerId?: string;
  customerName?: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  profit: number;
  paymentMethod: 'cash' | 'card' | 'split' | 'balance';
  paymentDetails: {
    cash?: number;
    card?: number;
    balance?: number;
    change?: number;
  };
  status: 'completed' | 'held' | 'refunded';
  createdAt: string;
  notes?: string;
}

export interface Settings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeEmail: string;
  currency: 'USD' | 'AED' | 'EUR' | 'GBP';
  taxRate: number;
  taxEnabled: boolean;
  loyaltyEnabled: boolean;
  loyaltyRate: number;
  tierThresholds: {
    bronze: number;
    silver: number;
    gold: number;
    platinum: number;
  };
  receiptHeader: string;
  receiptFooter: string;
  autoLockEnabled: boolean;
  idleTimeout: number;
  soundsEnabled: boolean;
}

class LocalStorage {
  private getItem<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  private setItem(key: string, value: any): void {
    localStorage.setItem(key, JSON.stringify(value));
  }

  // Cashiers
  getCashiers(): Cashier[] {
    return this.getItem('cashiers', []);
  }

  saveCashiers(cashiers: Cashier[]): void {
    this.setItem('cashiers', cashiers);
  }

  addCashier(cashier: Omit<Cashier, 'id' | 'createdAt'>): Cashier {
    const cashiers = this.getCashiers();
    const newCashier: Cashier = {
      ...cashier,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    cashiers.push(newCashier);
    this.saveCashiers(cashiers);
    return newCashier;
  }

  getCashierByPin(pin: string): Cashier | undefined {
    return this.getCashiers().find(c => c.pin === pin);
  }

  // Products
  getProducts(): Product[] {
    return this.getItem('products', []);
  }

  saveProducts(products: Product[]): void {
    this.setItem('products', products);
  }

  addProduct(product: Omit<Product, 'id'>): Product {
    const products = this.getProducts();
    const newProduct: Product = {
      ...product,
      id: crypto.randomUUID(),
    };
    products.push(newProduct);
    this.saveProducts(products);
    return newProduct;
  }

  updateProduct(id: string, updates: Partial<Product>): void {
    const products = this.getProducts();
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) {
      products[index] = { ...products[index], ...updates };
      this.saveProducts(products);
    }
  }

  deleteProduct(id: string): void {
    const products = this.getProducts();
    this.saveProducts(products.filter(p => p.id !== id));
  }

  getProductByCode(code: string): Product | undefined {
    return this.getProducts().find(p => p.code === code && !p.archived);
  }

  // Customers
  getCustomers(): Customer[] {
    return this.getItem('customers', []);
  }

  saveCustomers(customers: Customer[]): void {
    this.setItem('customers', customers);
  }

  addCustomer(customer: Omit<Customer, 'id' | 'createdAt' | 'totalSpent' | 'visits' | 'lastVisit'>): Customer {
    const customers = this.getCustomers();
    const newCustomer: Customer = {
      ...customer,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      totalSpent: 0,
      visits: 0,
      lastVisit: new Date().toISOString(),
    };
    customers.push(newCustomer);
    this.saveCustomers(customers);
    return newCustomer;
  }

  updateCustomer(id: string, updates: Partial<Customer>): void {
    const customers = this.getCustomers();
    const index = customers.findIndex(c => c.id === id);
    if (index !== -1) {
      customers[index] = { ...customers[index], ...updates };
      this.saveCustomers(customers);
    }
  }

  deleteCustomer(id: string): void {
    const customers = this.getCustomers();
    this.saveCustomers(customers.filter(c => c.id !== id));
  }

  // Orders
  getOrders(): Order[] {
    return this.getItem('orders', []);
  }

  saveOrders(orders: Order[]): void {
    this.setItem('orders', orders);
  }

  addOrder(order: Omit<Order, 'id' | 'transactionId' | 'createdAt'>): Order {
    const orders = this.getOrders();
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');
    const orderNum = String(orders.filter(o => o.createdAt.startsWith(date.toISOString().split('T')[0])).length + 1).padStart(4, '0');
    
    const newOrder: Order = {
      ...order,
      id: crypto.randomUUID(),
      transactionId: `TXN-${dateStr}-${orderNum}`,
      createdAt: date.toISOString(),
    };
    orders.push(newOrder);
    this.saveOrders(orders);

    // Update customer stats if customer selected
    if (order.customerId) {
      const customer = this.getCustomers().find(c => c.id === order.customerId);
      if (customer) {
        const loyaltyEarned = order.total * (this.getSettings().loyaltyRate / 100);
        this.updateCustomer(order.customerId, {
          totalSpent: customer.totalSpent + order.total,
          visits: customer.visits + 1,
          lastVisit: date.toISOString(),
          balance: customer.balance + loyaltyEarned,
          points: customer.points + Math.floor(loyaltyEarned * 100),
        });
      }
    }

    // Update product stock
    order.items.forEach(item => {
      const product = this.getProducts().find(p => p.id === item.productId);
      if (product) {
        this.updateProduct(product.id, {
          stock: Math.max(0, product.stock - item.quantity)
        });
      }
    });

    return newOrder;
  }

  getHeldOrders(): Order[] {
    return this.getOrders().filter(o => o.status === 'held');
  }

  // Settings
  getSettings(): Settings {
    return this.getItem('settings', {
      storeName: 'Premium POS Store',
      storeAddress: '123 Main Street, City, State 12345',
      storePhone: '+1 (555) 123-4567',
      storeEmail: 'store@example.com',
      currency: 'USD',
      taxRate: 5,
      taxEnabled: true,
      loyaltyEnabled: true,
      loyaltyRate: 5,
      tierThresholds: {
        bronze: 0,
        silver: 1000,
        gold: 5000,
        platinum: 10000,
      },
      receiptHeader: 'Thank you for shopping with us!',
      receiptFooter: 'Visit us again soon!\nwww.premiumpos.com',
      autoLockEnabled: true,
      idleTimeout: 2,
      soundsEnabled: true,
    });
  }

  saveSettings(settings: Settings): void {
    this.setItem('settings', settings);
  }

  updateSettings(updates: Partial<Settings>): void {
    const settings = this.getSettings();
    this.saveSettings({ ...settings, ...updates });
  }

  // Session
  getCurrentCashier(): Cashier | null {
    return this.getItem('currentCashier', null);
  }

  setCurrentCashier(cashier: Cashier | null): void {
    this.setItem('currentCashier', cashier);
  }

  // Initialize with sample data
  initializeSampleData(): void {
    // Add admin if no cashiers exist
    const cashiers = this.getCashiers();
    if (cashiers.length === 0) {
      this.addCashier({
        name: 'Admin',
        pin: '1234',
        role: 'admin',
      });
    }

    // Add sample products if none exist
    const products = this.getProducts();
    if (products.length === 0) {
      const sampleProducts = [
        { code: 'PRD001', name: 'Premium Coffee', category: 'Drinks', price: 10.00, cost: 6.00, stock: 50, lowStockThreshold: 10, sku: 'CF-001', supplier: 'Coffee Co.', taxable: true, archived: false },
        { code: 'PRD002', name: 'Croissant', category: 'Food', price: 4.99, cost: 2.50, stock: 30, lowStockThreshold: 10, sku: 'BKR-001', supplier: 'Local Bakery', taxable: true, archived: false },
        { code: 'PRD003', name: 'Fresh Juice', category: 'Drinks', price: 5.99, cost: 3.20, stock: 25, lowStockThreshold: 10, sku: 'JCE-001', supplier: 'Juice Plus', taxable: false, archived: false },
        { code: 'PRD004', name: 'Sandwich', category: 'Food', price: 8.99, cost: 5.00, stock: 20, lowStockThreshold: 5, sku: 'SDW-001', supplier: 'Deli Fresh', taxable: true, archived: false },
        { code: 'PRD005', name: 'Salad Bowl', category: 'Food', price: 12.99, cost: 7.00, stock: 15, lowStockThreshold: 5, sku: 'SLD-001', supplier: 'Green Gardens', taxable: true, archived: false },
      ];
      sampleProducts.forEach(p => this.addProduct(p));
    }
  }
}

export const storage = new LocalStorage();
