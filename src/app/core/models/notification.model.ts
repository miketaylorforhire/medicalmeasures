import { UserRole } from '../auth/auth.service';

export interface AppNotification {
  id: string;
  type: 'care_gap' | 'abstraction' | 'report' | 'system';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  link?: string;
  severity: 'info' | 'warning' | 'urgent';
  roles?: UserRole[]; // undefined = all roles
}
