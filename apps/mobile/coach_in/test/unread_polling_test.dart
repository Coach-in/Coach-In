import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:coach_in/screens/main_shell.dart';

import 'helpers/fake_api.dart';

int _countCalls(FakeApi api) => api.requests
    .where((r) => r.method == 'GET' && r.url.path == '/notifications/unread-count')
    .length;

void main() {
  setUpAll(setUpFakeSession);

  testWidgets('the badge is polled on the interval and stops when disposed',
      (tester) async {
    var count = 2;
    final api = FakeApi({'GET /notifications/unread-count': ok({'count': 2})});
    // Make the answer change between polls.
    api.routes['GET /notifications/unread-count'] = ok({'count': count});

    await api.run(() async {
      await tester.pumpWidget(const MaterialApp(
        home: MainShell(pollInterval: Duration(seconds: 30)),
      ));
      await tester.pump(const Duration(milliseconds: 10));
      expect(_countCalls(api), 1);
      expect(find.text('2'), findsOneWidget);

      count = 5;
      api.routes['GET /notifications/unread-count'] = ok({'count': count});
      await tester.pump(const Duration(seconds: 30));
      await tester.pump(const Duration(milliseconds: 10));
      expect(_countCalls(api), 2);
      expect(find.text('5'), findsOneWidget);

      await tester.pump(const Duration(seconds: 30));
      expect(_countCalls(api), 3);

      // Leaving the shell cancels the timer: no further requests.
      await tester.pumpWidget(const MaterialApp(home: SizedBox()));
      await tester.pump(const Duration(seconds: 90));
      expect(_countCalls(api), 3);
    });
  });

  testWidgets('polling pauses in the background and resumes with a refresh',
      (tester) async {
    final api = FakeApi({'GET /notifications/unread-count': ok({'count': 1})});
    await api.run(() async {
      await tester.pumpWidget(const MaterialApp(home: MainShell()));
      await tester.pump(const Duration(milliseconds: 10));
      expect(_countCalls(api), 1);

      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      await tester.pump(const Duration(seconds: 120));
      expect(_countCalls(api), 1);

      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump(const Duration(milliseconds: 10));
      expect(_countCalls(api), 2);

      await tester.pump(const Duration(seconds: 30));
      expect(_countCalls(api), 3);

      await tester.pumpWidget(const SizedBox());
    });
  });
}
