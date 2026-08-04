export interface Supplier {
  id: string;
  name: string;
  contact_name?: string;
  phone_number?: string;
  email?: string;
  category: 'feed' | 'chicks' | 'medicine' | 'equipment' | 'other';
  notes?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone_number?: string;
  email?: string;
  location?: string;
  customer_type: 'wholesale' | 'retail' | 'other';
  notes?: string;
}

export interface Employee {
  id: string;
  name: string;
  role: 'manager' | 'worker' | 'vet' | 'other';
  phone_number?: string;
  salary?: number;
  start_date?: string;
  is_active: boolean;
}
