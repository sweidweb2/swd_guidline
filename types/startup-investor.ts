export type StartupInvestor = {
  id: string;
  name: string;
  website: string | null;
  referralLink: string | null;
  referralPlatform: string | null;
  goal: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StartupInvestorPage = {
  items: StartupInvestor[];
  /** Rows matching the filters. */
  total: number;
  /** Rows in the whole table. */
  totalAll: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
