export type BookStatus = 'reading' | 'finished' | 'toread';

export interface Book {
  id: string;
  title: string;
  author: string;
  coverColor: string; // CSS class for background color fallback
  coverUrl?: string; // New field for book thumbnail
  status: BookStatus;
  category?: string; // Comma separated categories
  addedAt: number;
  summary?: string; // AI generated summary
}

export interface Insight {
  id: string;
  bookId: string;
  content: string;
  pageNumber?: string;
  createdAt: number;
  aiReflection?: string; // AI generated commentary
  tags: string[];
}

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
