import ReduxProvider from "@/components/providers/redux-provider";

export default function JobsDataLayout({ children }: { children: React.ReactNode }) {
  return <ReduxProvider>{children}</ReduxProvider>;
}
