class UserProfile {
  final String id;
  final String username;
  final String email;
  final String? profilePicture;
  final bool hasActiveSubscription;
  final String? carMake;
  final String? carModel;
  final String? carModifications;
  final List<String> friends;
  final List<String> bookmarkedEvents;
  final String? currentStatus;
  final String? currentEventId;

  const UserProfile({
    required this.id,
    required this.username,
    required this.email,
    this.profilePicture,
    this.hasActiveSubscription = false,
    this.carMake,
    this.carModel,
    this.carModifications,
    this.friends = const [],
    this.bookmarkedEvents = const [],
    this.currentStatus,
    this.currentEventId,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) => UserProfile(
        id: json['id'] as String,
        username: json['username'] as String? ?? '',
        email: json['email'] as String? ?? '',
        profilePicture: json['profile_picture'] as String?,
        hasActiveSubscription: json['has_active_subscription'] as bool? ?? false,
        carMake: json['car_make'] as String?,
        carModel: json['car_model'] as String?,
        carModifications: json['car_modifications'] as String?,
        friends: (json['friends'] as List<dynamic>?)?.cast<String>() ?? [],
        bookmarkedEvents: (json['bookmarked_events'] as List<dynamic>?)?.cast<String>() ?? [],
        currentStatus: json['current_status'] as String?,
        currentEventId: json['current_event_id'] as String?,
      );
}
