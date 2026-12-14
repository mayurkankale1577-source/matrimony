import Link from "next/link";
import { getAllUsers } from "@/services/user.service";

export default async function AdminUsersPage({ searchParams }) {
  const params = await searchParams;

  const requestedPage = Number(params.page) || 1;

  const result = await getAllUsers(requestedPage, 10);

  const {
    users,
    total,
    totalPages,
    currentPage,
  } = result;

  return (
    <div className="min-w-0">
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h1 className="text-3xl font-bold">
          Manage Users
        </h1>

        <p className="text-gray-600 mt-2">
          Total Registered Users: {total}
        </p>
      </div>

      {/* Mobile horizontal scroll */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="min-w-[950px] w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-4 whitespace-nowrap">ID</th>
                <th className="p-4 whitespace-nowrap">Name</th>
                <th className="p-4 whitespace-nowrap">Email</th>
                <th className="p-4 whitespace-nowrap">Gender</th>
                <th className="p-4 whitespace-nowrap">Role</th>
                <th className="p-4 whitespace-nowrap">Premium</th>
                <th className="p-4 whitespace-nowrap">Joined</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-t hover:bg-gray-50"
                >
                  <td className="p-4 whitespace-nowrap">
                    {user.id}
                  </td>

                  <td className="p-4 font-medium whitespace-nowrap">
                    {user.full_name}
                  </td>

                  <td className="p-4 whitespace-nowrap">
                    {user.email}
                  </td>

                  <td className="p-4 capitalize whitespace-nowrap">
                    {user.gender}
                  </td>

                  <td className="p-4 whitespace-nowrap">
                    {user.role}
                  </td>

                  <td className="p-4 whitespace-nowrap">
                    {user.is_premium ? "Yes" : "No"}
                  </td>

                  <td className="p-4 whitespace-nowrap">
                    {user.created_at
                      ? new Date(user.created_at).toLocaleDateString()
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {users.length === 0 && (
          <p className="p-6 text-center text-gray-500">
            No users found.
          </p>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {currentPage > 1 && (
            <Link
              href={`?page=${currentPage - 1}`}
              className="px-4 py-2 bg-white border rounded-lg hover:bg-gray-100"
            >
              Previous
            </Link>
          )}

          {Array.from(
            { length: totalPages },
            (_, index) => index + 1
          ).map((pageNumber) => (
            <Link
              key={pageNumber}
              href={`?page=${pageNumber}`}
              className={`px-4 py-2 border rounded-lg ${
                pageNumber === currentPage
                  ? "bg-pink-600 text-white border-pink-600"
                  : "bg-white hover:bg-gray-100"
              }`}
            >
              {pageNumber}
            </Link>
          ))}

          {currentPage < totalPages && (
            <Link
              href={`?page=${currentPage + 1}`}
              className="px-4 py-2 bg-white border rounded-lg hover:bg-gray-100"
            >
              Next
            </Link>
          )}
        </div>
      )}
    </div>
  );
}