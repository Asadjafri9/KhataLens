"use client";

import dynamic from "next/dynamic";

const Login = dynamic(() => import("@/screens/Login"), {
  ssr: false,
  loading: () => <main className="min-h-screen bg-background" aria-busy="true" />,
});

export default function LoginClient() {
  return <Login />;
}
