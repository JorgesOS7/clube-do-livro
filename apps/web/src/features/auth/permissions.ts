import type { Role } from "@/api/types";

const staff: Role[] = ["admin", "moderator"];

export const can = {
  changeBook: (r: Role) => r === "admin",
  createEvents: (r: Role) => staff.includes(r),
  publishPosts: (r: Role) => staff.includes(r),
  hideComments: (r: Role) => staff.includes(r),
  deleteComments: (r: Role) => r === "admin",
  manageMembers: (r: Role) => r === "admin",
  openPanel: (r: Role) => staff.includes(r),
};
