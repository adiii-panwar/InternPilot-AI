import { supabase } from "./supabase";

function requireClient() {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add the VITE_SUPABASE_URL and publishable key.");
  }
  return supabase;
}

function unwrap(result) {
  if (result.error) throw result.error;
  return result.data;
}

function mapStudent(row) {
  return {
    id: row.id,
    name: row.full_name,
    username: row.username,
    college: row.college ?? "",
    year: row.academic_year,
    field: row.field_of_study || row.interests?.[0] || "Career exploration",
    skills: Array.isArray(row.skills) ? row.skills : [],
    interests: Array.isArray(row.interests) ? row.interests : [],
  };
}

export async function loadWorkspace(userId) {
  const client = requireClient();
  const profileResult = await client
    .rpc("get_my_student_profile")
    .single();
  const profileRow = unwrap(profileResult);
  if (!profileRow) throw new Error("Your student profile is missing. Run supabase/schema.sql and sign in again.");

  const results = await Promise.all([
    client.from("privacy_settings").select("profile_visible, activity_visible, friend_requests_enabled, show_college").eq("user_id", userId).single(),
    client.from("internships").select("id, title, company, location, mode, eligible_years, required_skills, deadline, category, description, source_url, is_fictional").order("deadline"),
    client.from("saved_internships").select("internship_id").eq("user_id", userId),
    client.from("applications").select("id, internship_id, status, applied_at, notes").eq("user_id", userId).order("created_at", { ascending: false }),
    client.from("friendships").select("friend_id").eq("user_id", userId),
    client.from("friend_requests").select("id, from_user_id, to_user_id, status, created_at").eq("from_user_id", userId).eq("status", "pending"),
    client.from("friend_requests").select("id, from_user_id, to_user_id, status, created_at").eq("to_user_id", userId).eq("status", "pending"),
    client.from("student_profiles").select("id, username, full_name, academic_year, field_of_study, skills, interests"),
    client.from("career_activities").select("id, user_id, body, created_at").order("created_at", { ascending: false }).limit(100),
    client.from("activity_likes").select("activity_id").eq("user_id", userId),
    client.from("notifications").select("id, type, title, body, metadata, read_at, created_at").is("dismissed_at", null).order("created_at", { ascending: false }).limit(100),
    client.from("roadmap_progress").select("career_path, skill").eq("user_id", userId),
    client.from("shared_internships").select("id, internship_id, from_user_id, to_user_id, created_at").or(`from_user_id.eq.${userId},to_user_id.eq.${userId}`).order("created_at", { ascending: false }),
  ]);
  const [
    privacyResult,
    internshipsResult,
    savedResult,
    applicationsResult,
    friendshipsResult,
    outgoingRequestsResult,
    incomingRequestsResult,
    studentsResult,
    activitiesResult,
    likesResult,
    notificationsResult,
    roadmapResult,
    sharesResult,
  ] = results;
  const privacy = unwrap(privacyResult);
  const internships = unwrap(internshipsResult) ?? [];
  const saved = unwrap(savedResult) ?? [];
  const applications = unwrap(applicationsResult) ?? [];
  const friendships = unwrap(friendshipsResult) ?? [];
  const outgoingRequests = unwrap(outgoingRequestsResult) ?? [];
  const incomingRequests = unwrap(incomingRequestsResult) ?? [];
  const students = unwrap(studentsResult) ?? [];
  const activities = unwrap(activitiesResult) ?? [];
  const likes = unwrap(likesResult) ?? [];
  const notifications = unwrap(notificationsResult) ?? [];
  const roadmap = unwrap(roadmapResult) ?? [];
  const shares = unwrap(sharesResult) ?? [];
  const studentsById = new Map(students.map((student) => [student.id, mapStudent(student)]));

  return {
    profile: {
      ...mapStudent(profileRow),
      private: !privacy.profile_visible,
    },
    privacy,
    internships,
    saved: saved.map((item) => Number(item.internship_id)),
    apps: applications.map((application) => ({
      id: Number(application.internship_id),
      applicationId: application.id,
      status: application.status,
      date: application.applied_at,
      notes: application.notes,
    })),
    connections: friendships.map((friendship) => friendship.friend_id),
    friends: students
      .filter((student) => student.id !== userId)
      .map(mapStudent),
    outgoingRequests,
    incomingRequests,
    updates: activities.map((activity) => ({
      id: activity.id,
      userId: activity.user_id,
      userName: studentsById.get(activity.user_id)?.name ?? "A student",
      username: studentsById.get(activity.user_id)?.username ?? "student",
      text: activity.body,
      createdAt: activity.created_at,
    })),
    likes: likes.map((like) => like.activity_id),
    notifications: notifications.map((notification) => ({
      id: notification.id,
      text: notification.body ? `${notification.title} — ${notification.body}` : notification.title,
      read: Boolean(notification.read_at),
      title: notification.title,
      body: notification.body,
      metadata: notification.metadata,
      createdAt: notification.created_at,
    })),
    progress: roadmap.map((item) => `${item.career_path}${item.skill}`),
    sharedInternships: shares,
  };
}

export async function saveInternship(userId, internshipId, shouldSave) {
  const client = requireClient();
  const query = shouldSave
    ? client.from("saved_internships").insert({ user_id: userId, internship_id: internshipId })
    : client.from("saved_internships").delete().eq("user_id", userId).eq("internship_id", internshipId);
  unwrap(await query);
}

export async function trackApplication(userId, internshipId) {
  const client = requireClient();
  return unwrap(await client
    .from("applications")
    .insert({ user_id: userId, internship_id: internshipId })
    .select("id, internship_id, status, applied_at, notes")
    .single());
}

export async function updateApplication(userId, internshipId, changes) {
  const client = requireClient();
  unwrap(await client
    .from("applications")
    .update(changes)
    .eq("user_id", userId)
    .eq("internship_id", internshipId));
}

export async function deleteApplication(userId, internshipId) {
  const client = requireClient();
  unwrap(await client
    .from("applications")
    .delete()
    .eq("user_id", userId)
    .eq("internship_id", internshipId));
}

export async function updateStudentProfile(userId, profile) {
  const client = requireClient();
  unwrap(await client
    .from("student_profiles")
    .update({
      full_name: profile.name.trim(),
      username: profile.username.trim(),
      college: profile.college.trim(),
      academic_year: Number(profile.year),
      field_of_study: profile.interests?.[0] ?? "",
      skills: profile.skills.map((skill) => skill.trim()).filter(Boolean),
      interests: profile.interests,
    })
    .eq("id", userId));
}

export async function updatePrivacySettings(userId, changes) {
  const client = requireClient();
  unwrap(await client
    .from("privacy_settings")
    .update(changes)
    .eq("user_id", userId));
}

export async function sendFriendRequest(fromUserId, toUserId) {
  const client = requireClient();
  unwrap(await client
    .from("friend_requests")
    .insert({ from_user_id: fromUserId, to_user_id: toUserId }));
}

export async function answerFriendRequest(requestId, accept) {
  const client = requireClient();
  unwrap(await client.rpc(accept ? "accept_friend_request" : "decline_friend_request", {
    request_id: requestId,
  }));
}

export async function cancelFriendRequest(requestId) {
  const client = requireClient();
  unwrap(await client.rpc("cancel_friend_request", { request_id: requestId }));
}

export async function removeFriend(friendId) {
  const client = requireClient();
  unwrap(await client.rpc("remove_friend", { friend_user_id: friendId }));
}

export async function createCareerActivity(userId, body) {
  const client = requireClient();
  unwrap(await client.from("career_activities").insert({ user_id: userId, body }));
}

export async function toggleActivityLike(userId, activityId, shouldLike) {
  const client = requireClient();
  const query = shouldLike
    ? client.from("activity_likes").insert({ user_id: userId, activity_id: activityId })
    : client.from("activity_likes").delete().eq("user_id", userId).eq("activity_id", activityId);
  unwrap(await query);
}

export async function shareInternship(userId, friendId, internshipId) {
  const client = requireClient();
  unwrap(await client.from("shared_internships").insert({
    from_user_id: userId,
    to_user_id: friendId,
    internship_id: internshipId,
  }));
}

export async function toggleRoadmapProgress(userId, careerPath, skill, completed) {
  const client = requireClient();
  const query = completed
    ? client.from("roadmap_progress").upsert(
        { user_id: userId, career_path: careerPath, skill },
        { onConflict: "user_id,career_path,skill" },
      )
    : client.from("roadmap_progress").delete()
      .eq("user_id", userId)
      .eq("career_path", careerPath)
      .eq("skill", skill);
  unwrap(await query);
}

export async function markNotificationsRead(userId) {
  const client = requireClient();
  unwrap(await client
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null));
}

export async function dismissNotification(userId, notificationId) {
  const client = requireClient();
  unwrap(await client
    .from("notifications")
    .update({ dismissed_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("id", notificationId));
}
