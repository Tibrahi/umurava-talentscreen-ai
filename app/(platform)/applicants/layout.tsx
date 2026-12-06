import ReduxProvider from "@/components/providers/redux-provider";

export default function ApplicantsDataLayout({ children }: { children: React.ReactNode }) {
  return <ReduxProvider>{children}</ReduxProvider>;
}
