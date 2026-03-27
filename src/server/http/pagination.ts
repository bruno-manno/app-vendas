import { paginationQuerySchema } from "@/server/validation/schemas";

export type PaginationParams = {
  page: number;
  limit: number;
  skip: number;
};

export function parsePagination(url: string): PaginationParams {
  const searchParams = new URL(url).searchParams;
  const parsed = paginationQuerySchema.safeParse({
    page: searchParams.get("page") ?? 1,
    limit: searchParams.get("limit") ?? 20,
  });
  const values = parsed.success ? parsed.data : { page: 1, limit: 20 };
  return {
    page: values.page,
    limit: values.limit,
    skip: (values.page - 1) * values.limit,
  };
}
