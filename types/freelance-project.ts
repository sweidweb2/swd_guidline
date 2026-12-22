import type {
  FreelanceProjectStatus,
  FreelanceProjectType,
} from "@/constants/freelance-projects";

/** A freelance project as the /projects page shows it. Dates: YYYY-MM-DD. */
export type FreelanceProject = {
  id: string;
  clientName: string;
  clientNumber: string | null;
  niche: string | null;
  name: string;
  description: string | null;
  type: FreelanceProjectType;
  status: FreelanceProjectStatus;
  startDate: string;
  deadline: string | null;
  /** Actual finish date (completed projects only). */
  completedAt: string | null;
  repoUrl: string | null;
  liveUrl: string | null;
  notes: string | null;
  createdAt: string;
  /** Edit version (the row's updated_at, as the database wrote it). */
  updatedAt: string;
};

/** A project to pick (e.g. the pricing form's project select). */
export type FreelanceProjectOption = {
  id: string;
  name: string;
  clientName: string;
};
