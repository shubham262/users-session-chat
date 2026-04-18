"use client";

import { Button, Input } from "antd";

export default function Composer({
	value,
	onChange,
	onSend,
	isConnected,
	isSending,
}) {
	return (
		<div className="flex w-full flex-col gap-3 rounded-[28px] bg-white p-4 shadow-[0_18px_60px_rgba(15,23,42,0.08)] sm:flex-row sm:items-end">
			<div className="flex flex-1">
				<Input.TextArea
					value={value}
					onChange={(event) => onChange(event.target.value)}
					placeholder={
						isConnected
							? "Write a message"
							: "Connecting to live chat..."
					}
					autoSize={{ minRows: 2, maxRows: 5 }}
					onPressEnter={(event) => {
						if (!event.shiftKey) {
							event.preventDefault();
							onSend();
						}
					}}
					className="!rounded-2xl !px-4 !py-3"
				/>
			</div>
			<Button
				type="primary"
				size="large"
				onClick={onSend}
				disabled={!isConnected}
				loading={isSending}
				className="!h-12 !rounded-2xl !bg-slate-950 !px-6 !font-semibold !shadow-none"
			>
				Send
			</Button>
		</div>
	);
}
