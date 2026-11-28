import { UsersTable } from "@/components/users/users-table";
import { getCurrentPortalUser } from "@/data/auth";
import { listUsers } from "@/data/users";

type UsersPageProps = {
  searchParams: Promise<{ page?: string }>;
};

export default async function UsersPage({ searchParams }: UsersPageProps) {
  const [{ page: pageParam }, currentUser] = await Promise.all([
    searchParams,
    getCurrentPortalUser(),
  ]);

  const page = Number(pageParam ?? "1");
  const result = await listUsers(page);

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
