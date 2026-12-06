import ReduxProvider from "@/components/providers/redux-provider";

export default function ScreeningsDataLayout({ children }: { children: React.ReactNode }) {
  return <ReduxProvider>{children}</ReduxProvider>;
}
