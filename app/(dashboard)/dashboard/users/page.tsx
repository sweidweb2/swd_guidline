import { UsersTable } from "@/components/users/users-table";
import { getCurrentPortalUser } from "@/data/auth";
import { listUsers } from "@/data/users";

type UsersPageProps = {
  searchParams: Promise<{ page?: string }>;
};

export default async function UsersPage({ searchParams }: UsersPageProps) {
  const { page: pageParam } = await searchParams;
  const page = Number(pageParam ?? "1");

  // Current user is already loaded (and cached) by the dashboard layout.
  const [currentUser, result] = await Promise.all([
    getCurrentPortalUser(),
    listUsers(page),
  ]);

  if (result.status === "error") {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        {result.message}
      </div>
    );
  }

  return (
    <UsersTable data={result.data} currentUserId={currentUser?.id ?? ""} />
  );
}
