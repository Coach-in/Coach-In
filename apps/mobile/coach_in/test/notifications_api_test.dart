import 'package:flutter_test/flutter_test.dart';

import 'package:coach_in/services/api_service.dart';

import 'helpers/fake_api.dart';

void main() {
  setUpAll(setUpFakeSession);

  test('fetchUnreadNotificationCount reads the count', () async {
    final api = FakeApi({
      'GET /notifications/unread-count': ok({'count': 3}),
    });
    expect(await api.run(() => ApiService().fetchUnreadNotificationCount()), 3);
  });

  test('markAllNotificationsSeen posts to read-all and returns updated',
      () async {
    final api = FakeApi({
      'POST /notifications/read-all': ok({'updated': 2}),
    });
    expect(await api.run(() => ApiService().markAllNotificationsSeen()), 2);
    expect(api.lastRequest('POST', '/notifications/read-all'), isNotNull);
  });

  test('both throw when the API fails', () async {
    final api = FakeApi({
      'GET /notifications/unread-count': failure(500, 'boom'),
      'POST /notifications/read-all': failure(500, 'boom'),
    });
    await expectLater(
        api.run(() => ApiService().fetchUnreadNotificationCount()), throwsA(anything));
    await expectLater(
        api.run(() => ApiService().markAllNotificationsSeen()), throwsA(anything));
  });
}
