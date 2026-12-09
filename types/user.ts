import type { Tables } from "@/types/database";

export type Profile = Tables<"profiles">;

export type PortalUser = {
  id: string;
  email: string;
  fullName: string;
  isAdmin: boolean;
};

export type PaginatedProfiles = {
  items: Profile[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
