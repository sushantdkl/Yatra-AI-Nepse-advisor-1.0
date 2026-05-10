// Common Response DTOs
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  timestamp: Date;
}

export interface PaginationQuery {
  page: number;
  limit: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ErrorResponse {
  success: false;
  message: string;
  error?: any;
  timestamp: Date;
}
