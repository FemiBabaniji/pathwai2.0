const roles = ["operator", "member", "client", "external AI"] as const;
const devices = ["desktop", "tablet", "mobile"] as const;

export function PortalPreviewModeSwitch() {
  return (
    <div className="flex items-center gap-1 rounded-[6px] border border-[rgba(27,27,24,0.10)] bg-white p-1">
      {roles.slice(0, 3).map((role) => (
        <span
          key={role}
          className={`rounded-[5px] px-2 py-1 text-xs ${role === "operator" ? "bg-[#1B1B18] text-white" : "text-[#46443E]"}`}
        >
          {role}
        </span>
      ))}
      <span className="h-5 w-px bg-[rgba(27,27,24,0.10)]" />
      {devices.map((device) => (
        <span key={device} className="rounded-[5px] px-2 py-1 text-xs text-[#46443E]">
          {device}
        </span>
      ))}
    </div>
  );
}
