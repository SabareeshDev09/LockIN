import {
  Activity,
  Code2,
  GraduationCap,
  LayoutDashboard,
  MessageSquareText,
  ShieldCheck,
  Sunrise,
  Target,
  Trophy,
  UserRound,
  Wallet,
  type LucideProps,
} from "lucide-react";

interface ModuleIconProps extends LucideProps {
  name: string;
}

export function ModuleIcon({ name, ...props }: ModuleIconProps) {
  switch (name) {
    case "layout-dashboard":
      return <LayoutDashboard {...props} />;
    case "activity":
      return <Activity {...props} />;
    case "target":
      return <Target {...props} />;
    case "graduation-cap":
      return <GraduationCap {...props} />;
    case "code-2":
      return <Code2 {...props} />;
    case "message-square-text":
      return <MessageSquareText {...props} />;
    case "wallet":
      return <Wallet {...props} />;
    case "trophy":
      return <Trophy {...props} />;
    case "sunrise":
      return <Sunrise {...props} />;
    case "user-round":
      return <UserRound {...props} />;
    case "shield-check":
      return <ShieldCheck {...props} />;
    default:
      return <LayoutDashboard {...props} />;
  }
}
