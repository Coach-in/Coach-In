import 'dart:async';

import 'package:flutter/material.dart';

import '../services/api_service.dart';
import '../widgets/app_bottom_nav.dart';
import './conversations_page.dart';
import './explore_page.dart';
import './profile_page.dart';
import './programmes_page.dart';
import './relationships_page.dart';

/// Root screen after login: one persistent bottom bar over five tabs.
///
/// Switching tabs only changes the visible child of an [IndexedStack], so there
/// is no route transition and each tab keeps its state. Tabs whose content
/// changes because of other users (connections, messages, programmes) are rebuilt, and
/// therefore reloaded, each time they are selected.
///
/// The unread notifications badge on the Profile tab is refreshed every
/// [pollInterval] while the app is in the foreground (there is no push channel,
/// and a live stream would need a new package).
class MainShell extends StatefulWidget {
  final Duration pollInterval;

  const MainShell({super.key, this.pollInterval = const Duration(seconds: 30)});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> with WidgetsBindingObserver {
  static const _reloadOnSelect = {1, 2, 3};

  int _index = 0;
  int _unread = 0;
  final List<int> _reloads = List.filled(AppBottomNav.items.length, 0);

  Timer? _poll;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _refreshUnread();
    _startPolling();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _poll?.cancel();
    super.dispose();
  }

  void _startPolling() {
    _poll?.cancel();
    _poll = Timer.periodic(widget.pollInterval, (_) => _refreshUnread());
  }

  /// No requests while the app is in the background; catch up on return.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _refreshUnread();
      _startPolling();
    } else {
      _poll?.cancel();
      _poll = null;
    }
  }

  /// The badge is best effort: a failed fetch keeps the previous value.
  Future<void> _refreshUnread() async {
    try {
      final count = await ApiService().fetchUnreadNotificationCount();
      if (mounted) setState(() => _unread = count);
    } catch (_) {}
  }

  void _select(int i) {
    _refreshUnread();
    if (i == _index) return;
    setState(() {
      _index = i;
      if (_reloadOnSelect.contains(i)) _reloads[i]++;
    });
  }

  Widget _tab(int i, Widget page) =>
      KeyedSubtree(key: ValueKey('tab-$i-${_reloads[i]}'), child: page);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: _index,
        children: [
          _tab(0, const ExplorePage()),
          _tab(1, const RelationshipsPage()),
          _tab(2, const ConversationsPage()),
          _tab(3, const ProgrammesPage()),
          _tab(4, const ProfilePage()),
        ],
      ),
      bottomNavigationBar: AppBottomNav(
        currentIndex: _index,
        onTap: _select,
        profileBadge: _unread,
      ),
    );
  }
}
