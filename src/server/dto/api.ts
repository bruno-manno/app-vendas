/** Shared shapes for JSON API bodies (extend per resource as needed). */
export type MoneyAmount = number;

export type PaginationMeta = {
  page: number;
  limit: number;
};

export type ListResult<T> = {
  items: T[];
  meta: PaginationMeta;
};
