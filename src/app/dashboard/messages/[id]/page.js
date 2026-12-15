import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import db from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import { getContactState } from "@/lib/contact-access";
import { getMessages, getUserById, markMessagesSeen } from "@/services/message.service";
import ChatBox from "@/app/components/ChatBox";
import { hasActivePremium } from "@/services/user.service";

function ChatNotice({ title, description }) {
  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-12 sm:px-6">
      <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-violet-50 text-2xl" aria-hidden="true">💬</div>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        <Link href="/dashboard/messages" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-pink-700">
          Back to messages
        </Link>
      </section>
    </main>
  );
}

export default async function ChatPage({ params }) {
  const { id } = await params;
  const receiverId = Number(id);
  if (!Number.isSafeInteger(receiverId) || receiverId < 1) {
    return <ChatNotice title="Conversation not found" description="Choose a conversation from your messages list." />;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const currentUser = token ? verifyToken(token) : null;
  if (!currentUser) redirect("/login");

  if (currentUser.isDemo) {
    return <ChatNotice title="Chat is not saved in the review demo" description="This preview account has no saved conversations. Sign in with a regular account to use member messaging." />;
  }

  let isPremium = false;
  let accountExists = false;
  try {
    const [userRows] = await db.query("SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ? LIMIT 1", [currentUser.id]);
    accountExists = userRows.length > 0;
    isPremium = hasActivePremium(userRows[0]);
  } catch (error) {
    console.error("Chat access check failed:", error.code || error.message);
    return <ChatNotice title="Chat is temporarily unavailable" description="We could not connect to the messaging service. Your account is safe; please try again later." />;
  }

  if (!accountExists) redirect("/login");
  if (!isPremium) redirect("/dashboard/premium");

  try {
    const [targetProfiles] = await db.query("SELECT visibility FROM profiles WHERE user_id = ? LIMIT 1", [receiverId]);
    if (!targetProfiles.length) {
      return <ChatNotice title="Profile not found" description="This member profile is no longer available." />;
    }
    const contactState = await getContactState(currentUser.id, receiverId);
    if (contactState.blocked) {
      return <ChatNotice title="Conversation unavailable" description="Messaging between these accounts is currently blocked." />;
    }
    if (targetProfiles[0].visibility === "private" && contactState.requestStatus !== "accepted") {
      return <ChatNotice title="Contact request required" description="This member has a private profile. Send a contact request and wait for approval before starting a conversation." />;
    }
  } catch (error) {
    console.error("Chat privacy check failed:", error.code || error.message);
    return <ChatNotice title="Conversation is temporarily unavailable" description="We could not check this member's privacy settings. Please try again later." />;
  }

  let messages;
  let otherUser;
  try {
    await markMessagesSeen(currentUser.id, receiverId);
    messages = await getMessages(currentUser.id, receiverId);
    otherUser = await getUserById(receiverId);
    if (messages === null) throw new Error("Message history is unavailable.");
  } catch (error) {
    console.error("Chat data unavailable:", error.code || error.message);
    return <ChatNotice title="Conversation is temporarily unavailable" description="Your conversation could not be loaded right now. Return to messages and try again in a little while." />;
  }

  if (!otherUser) {
    return <ChatNotice title="Conversation not found" description="This member account may no longer be available." />;
  }

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-6 sm:px-6">
      <section className="mx-auto flex h-[min(78vh,760px)] max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <header className="flex items-center gap-4 bg-gradient-to-r from-pink-600 to-fuchsia-600 px-5 py-4 text-white">
          <Link href="/dashboard/messages" aria-label="Back to messages" className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15 transition hover:bg-white/25">
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5"><path d="M12.5 4.5 7 10l5.5 5.5M7.5 10H17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15 font-semibold" aria-hidden="true">
            {(otherUser.full_name || "M").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold">{otherUser.full_name || "Member"}</h1>
          </div>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5">
          {messages.length === 0 ? (
            <div className="flex h-full min-h-40 items-center justify-center text-center text-sm text-slate-500">
              This is the start of your conversation. Say hello when you are ready.
            </div>
          ) : messages.map((message) => {
            const ownMessage = Number(message.sender_id) === Number(currentUser.id);
            return (
              <div key={message.id} className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${ownMessage ? "rounded-br-md bg-pink-600 text-white" : "rounded-bl-md border border-slate-100 bg-white text-slate-800"}`}>
                  <p className="whitespace-pre-wrap break-words text-sm">{message.message}</p>
                  {ownMessage && <p className="mt-1 text-right text-[11px] opacity-75">{message.is_seen ? "Seen" : "Sent"}</p>}
                </div>
              </div>
            );
          })}
        </div>

        <ChatBox receiverId={receiverId} />
      </section>
    </main>
  );
}
