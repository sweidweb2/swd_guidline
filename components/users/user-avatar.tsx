import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/lib/initials";
import { cn } from "@/lib/utils";

type UserAvatarProps = {
  name: string;
  className?: string;
  size?: "default" | "sm" | "lg";
};

export function UserAvatar({
  name,
  className,
  size = "default",
}: UserAvatarProps) {
  return (
    <Avatar size={size} className={cn(className)}>
      <AvatarFallback className="bg-primary/15 text-xs font-medium text-primary">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
