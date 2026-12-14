import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:coach_in/widgets/app_bottom_nav.dart';

void main() {
  Widget nav(int badge) => MaterialApp(
        home: Scaffold(
          bottomNavigationBar: AppBottomNav(
            currentIndex: 0,
            onTap: (_) {},
            profileBadge: badge,
          ),
        ),
      );

  testWidgets('the unread badge sits on the Profile tab, whatever the tab count',
      (tester) async {
    await tester.pumpWidget(nav(3));

    expect(find.text('3'), findsOneWidget);
    expect(
      find.descendant(
        of: find.widgetWithIcon(Badge, Icons.person),
        matching: find.text('3'),
      ),
      findsOneWidget,
    );
  });

  testWidgets('no badge is drawn when nothing is unread', (tester) async {
    await tester.pumpWidget(nav(0));
    expect(find.text('0'), findsNothing);
  });
}
