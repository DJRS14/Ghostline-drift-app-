import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/user_profile.dart';

const _keyTheme = 'ghostline_theme';

class AuthProvider with ChangeNotifier {
  UserProfile? _user;
  bool _isLoading = true;
  String _theme = 'dark';

  UserProfile? get user => _user;
  bool get isLoading => _isLoading;
  String get theme => _theme;
  bool get isLoggedIn => _user != null;

  AuthProvider() {
    _loadTheme();
    _initAuth();
  }

  Future<void> _loadTheme() async {
    final prefs = await SharedPreferences.getInstance();
    _theme = prefs.getString(_keyTheme) ?? 'dark';
  }

  Future<void> setTheme(String value) async {
    if (_theme == value) return;
    _theme = value;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keyTheme, value);
    notifyListeners();
  }

  Future<void> _initAuth() async {
    final session = Supabase.instance.client.auth.currentSession;
    if (session != null) {
      await _loadUserProfile(session.user.id);
    } else {
      _user = null;
      _isLoading = false;
      notifyListeners();
    }
    Supabase.instance.client.auth.onAuthStateChange.listen((data) async {
      final event = data.event;
      if (event == AuthChangeEvent.signedIn && data.session?.user != null) {
        await _loadUserProfile(data.session!.user.id);
      } else if (event == AuthChangeEvent.signedOut || event == AuthChangeEvent.userDeleted) {
        _user = null;
        _isLoading = false;
        notifyListeners();
      }
    });
  }

  Future<void> _loadUserProfile(String uid) async {
    try {
      final res = await Supabase.instance.client.from('profiles').select().eq('id', uid).maybeSingle();
      if (res != null) {
        final map = Map<String, dynamic>.from(res as Map);
        map['id'] = map['id'] ?? uid;
        _user = UserProfile.fromJson(map);
      } else {
        _user = UserProfile(id: uid, username: '', email: '', hasActiveSubscription: false);
      }
    } catch (_) {
      _user = UserProfile(id: uid, username: '', email: '', hasActiveSubscription: false);
    }
    _isLoading = false;
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    await Supabase.instance.client.auth.signInWithPassword(email: email, password: password);
    final uid = Supabase.instance.client.auth.currentUser?.id;
    if (uid != null) await _loadUserProfile(uid);
  }

  Future<void> signUp(String email, String password, {String? username}) async {
    await Supabase.instance.client.auth.signUp(email: email, password: password);
    final uid = Supabase.instance.client.auth.currentUser?.id;
    if (uid != null) {
      await Supabase.instance.client.from('profiles').upsert({
        'id': uid,
        'username': username ?? email.split('@').first,
        'email': email,
        'has_active_subscription': false,
      });
      await _loadUserProfile(uid);
    }
  }

  Future<void> signOut() async {
    await Supabase.instance.client.auth.signOut();
    _user = null;
    notifyListeners();
  }
}
