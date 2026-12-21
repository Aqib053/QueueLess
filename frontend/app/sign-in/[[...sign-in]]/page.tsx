import { SignIn } from "@clerk/nextjs";
import { QueueLessLogo } from "@/components/QueueLessLogo";

export default function StaffSignInPage() {
  return (
    <main className="host-shell min-h-screen text-zinc-100">
      <section className="grid min-h-screen w-full lg:grid-cols-2">
        <div className="flex flex-col justify-center space-y-6 px-6 py-12 sm:px-12 lg:px-20">
          <QueueLessLogo compact />
          <p className="max-w-sm text-sm text-zinc-400">
            Staff only. Sign in to manage your waitlist.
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
        <div className="relative hidden overflow-hidden border-l border-zinc-800/80 bg-[radial-gradient(circle_at_20%_25%,rgba(34,211,238,0.2),transparent_45%),radial-gradient(circle_at_80%_60%,rgba(59,130,246,0.18),transparent_50%),linear-gradient(160deg,#05070f_20%,#0b1226_100%)] p-16 lg:flex lg:flex-col lg:justify-center lg:gap-8">
          <p className="text-sm font-medium text-cyan-300">Staff portal</p>
          <div className="space-y-3">
            <h2 className="text-4xl font-semibold leading-tight tracking-tight text-white">
              Welcome back.
            </h2>
            <p className="animate-oneliner max-w-sm text-lg text-zinc-300">
              Run the waitlist, walk-ins and table-ready alerts.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
