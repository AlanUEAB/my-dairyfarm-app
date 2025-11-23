module.exports = {
  USER_ROLES: {
    MANAGER: 'manager',
    SHOPKEEPER: 'shopkeeper',
    FARMER: 'farmer'
  },
  
  PAYMENT_STATUS: {
    PENDING: 'pending',
    APPROVED: 'approved',
    CONFIRMED: 'confirmed',
    REJECTED: 'rejected'
  },

  // Milk collection sessions
  MILK_SESSIONS: {
    MORNING: 'morning',
    AFTERNOON: 'afternoon',
    EVENING: 'evening'
  },
  
  NOTIFICATION_TYPES: {
    PAYMENT: 'payment',
    MILK_RECORD: 'milk_record',
    SYSTEM: 'system',
    SUGGESTION: 'suggestion'
  },
  
  // Milk specific constants
  DEFAULT_PRICE_PER_LITER: 50,
  MIN_MILK_VOLUME: 0.1,
  
  // Report types
  REPORT_TYPES: {
    DAILY: 'daily',
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
    ANNUAL: 'annual'
  }
};