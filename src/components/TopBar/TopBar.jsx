import React from "react";
import IconLogo from "./IconLogo";
import { PAGES } from "../App";


export default function TopBar({ onNavigate, user }) {
return (
<header className="w-full border-b py-4 px-6 flex items-center justify-between">
<IconLogo />
<div>
{user ? (
<button className="px-3 py-2 border rounded" onClick={() => onNavigate(PAGES.DASHBOARD)}>Dashboard</button>
) : (
<>
<button className="bg-teal-600 text-white px-4 py-2 rounded mr-2" onClick={() => onNavigate(PAGES.LOGIN)}>Host a Poll</button>
<button className="border px-4 py-2 rounded" onClick={() => onNavigate(PAGES.PARTICIPANT)}>Join a Poll</button>
</>
)}
</div>
</header>
);
}