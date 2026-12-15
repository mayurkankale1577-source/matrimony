"use client";

export default function LogoutButton() {
  const handleLogout = async () => {
    await fetch("/api/logout", {
      method: "POST",
    });

    window.location.replace("/");
  };

  return (
    <button
      onClick={handleLogout}
      className="cursor-pointer rounded bg-red-100 p-3 text-left hover:bg-red-200"
    >
      🚪 Logout
    </button>
  );
}
