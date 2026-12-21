import { SignIn } from "@clerk/nextjs";
import { QueueLessLogo } from "@/components/QueueLessLogo";

export default function StaffSignInPage() {
  return (
    <main className="host-shell flex min-h-screen items-center px-4 py-8 text-zinc-100">
      <section className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-zinc-800/90 bg-zinc-950/80 shadow-[0_30px_80px_rgba(0,0,0,0.55)] lg:grid-cols-2">
        <div className="space-y-5 p-6 sm:p-10">
          <QueueLessLogo compact />
          <p className="max-w-sm text-sm font-medium text-cyan-200 sm:text-base">
            Staff access only - sign in to manage live queues and guest flow.
          </p>
          <div>
            <SignIn
              routing="path"
              path="/sign-in"
              forceRedirectUrl="/setup"
              signUpUrl="/sign-up"
              appearance={{
                elements: {
                  card: "bg-transparent shadow-none border-0",
                  headerTitle: "text-white",
                  headerSubtitle: "text-zinc-400",
                  socialButtonsBlockButton:
                    "border-zinc-700 bg-zinc-900 text-zinc-100 hover:bg-zinc-800",
                  dividerLine: "bg-zinc-800",
                  dividerText: "text-zinc-500",
                  formFieldLabel: "text-zinc-300",
                  formFieldInput:
                    "border-zinc-700 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500",
                  formButtonPrimary:
                    "bg-white text-black hover:bg-zinc-200 focus-visible:ring-zinc-300",
                  footerActionText: "text-zinc-400",
                  footerActionLink: "text-cyan-300 hover:text-cyan-200",
                },
              }}
            />
          </div>
        </div>
        <div className="relative hidden overflow-hidden border-l border-zinc-800/80 bg-[radial-gradient(circle_at_20%_25%,rgba(34,211,238,0.2),transparent_45%),radial-gradient(circle_at_80%_60%,rgba(59,130,246,0.18),transparent_50%),linear-gradient(160deg,#05070f_20%,#0b1226_100%)] p-10 lg:flex lg:flex-col lg:gap-8">
          <p className="max-w-xs text-xs uppercase tracking-[0.24em] text-cyan-300/80">
            QueueLess Staff Portal
          </p>
          <div className="space-y-3">
            <h2 className="font-display text-4xl font-semibold leading-tight text-white">
              Welcome back.
            </h2>
            <p className="animate-oneliner max-w-sm text-zinc-300">
              Keep queues moving smoothly with faster check-ins and better floor
              control.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
