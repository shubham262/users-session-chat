import "./globals.css";
import AntdProvider from "@/layouts/AntdProvider";
import { App as AntdApp } from "antd";

export const metadata = {
	title: "Session Chat",
	description: "Realtime session-based chat built with Next.js and MongoDB",
};

export default function RootLayout({ children }) {
	return (
		<html lang="en" className="h-full antialiased">
			<AntdProvider>
				<body className="min-h-full flex flex-col bg-slate-50">
					<AntdApp>{children}</AntdApp>
				</body>
			</AntdProvider>
		</html>
	);
}
