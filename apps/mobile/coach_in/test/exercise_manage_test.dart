import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:coach_in/services/api_service.dart';
import 'package:coach_in/utils/exercise_utils.dart';
import 'package:coach_in/widgets/exercise_picker.dart';

import 'helpers/fake_api.dart';

Map<String, dynamic> _ex(String id, String name, {String? coach, String? athlete}) =>
    {'id': id, 'name': name, 'createdById': coach, 'createdByAthleteId': athlete};

void main() {
  setUpAll(setUpFakeSession);

  test('isExerciseOwner matches the coach or athlete profile id only', () {
    expect(isExerciseOwner(_ex('1', 'a', coach: 'c1'), 'c1'), isTrue);
    expect(isExerciseOwner(_ex('1', 'a', athlete: 'a1'), 'a1'), isTrue);
    expect(isExerciseOwner(_ex('1', 'a', coach: 'c2'), 'c1'), isFalse);
    expect(isExerciseOwner(_ex('1', 'a'), 'c1'), isFalse);
    expect(isExerciseOwner(_ex('1', 'a', coach: 'c1'), null), isFalse);
    expect(isExerciseOwner({'name': 'Suggestion', 'isTemplate': true}, 'c1'), isFalse);
  });

  test('updateExercise patches name and description', () async {
    final api = FakeApi({'PATCH /exercices/e1': ok(_ex('e1', 'New'))});
    await api.run(() =>
        ApiService().updateExercise('e1', name: ' New ', description: ''));
    expect(api.lastJsonBody('PATCH', '/exercices/e1'),
        {'name': 'New', 'description': ''});
  });

  test('fetchOwnProfileId resolves the coach or athlete profile', () async {
    final coach = FakeApi({
      'GET /users/me': ok({'id': 'u', 'role': 'coach'}),
      'GET /coachs/me': ok({'id': 'c1'}),
    });
    expect(await coach.run(() => ApiService().fetchOwnProfileId()), 'c1');

    final athlete = FakeApi({
      'GET /users/me': ok({'id': 'u', 'role': 'athlete'}),
      'GET /athletes/me': ok({'id': 'a1'}),
    });
    expect(await athlete.run(() => ApiService().fetchOwnProfileId()), 'a1');
  });

  testWidgets('the creator can delete an exercise, others see no menu',
      (tester) async {
    final catalogue = [
      _ex('e1', 'Mine', coach: 'c1'),
      _ex('e2', 'Theirs', coach: 'c2'),
    ];
    final api = FakeApi({
      'GET /users/me': ok({'id': 'u', 'role': 'coach'}),
      'GET /coachs/me': ok({'id': 'c1'}),
      'DELETE /exercices/e1': noContent(),
    });
    tester.view.physicalSize = const Size(800, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await api.run(() async {
      await tester.pumpWidget(MaterialApp(
        home: Scaffold(body: ExercisePicker(catalogue: catalogue)),
      ));
      await tester.pumpAndSettle();

      expect(find.byType(PopupMenuButton<String>), findsOneWidget);
      await tester.tap(find.byType(PopupMenuButton<String>));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Supprimer'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Supprimer')); // confirm dialog
      await tester.pumpAndSettle();
    });

    expect(api.lastRequest('DELETE', '/exercices/e1'), isNotNull);
    expect(catalogue.map((e) => e['id']), ['e2']);
    expect(find.text('Mine'), findsNothing);
  });

  testWidgets('a 409 on delete keeps the exercise and shows the API message',
      (tester) async {
    final catalogue = [_ex('e1', 'Mine', coach: 'c1')];
    final api = FakeApi({
      'GET /users/me': ok({'id': 'u', 'role': 'coach'}),
      'GET /coachs/me': ok({'id': 'c1'}),
      'DELETE /exercices/e1': failure(409, 'Exercise used in a programme'),
    });
    tester.view.physicalSize = const Size(800, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await api.run(() async {
      await tester.pumpWidget(MaterialApp(
        home: Scaffold(body: ExercisePicker(catalogue: catalogue)),
      ));
      await tester.pumpAndSettle();
      await tester.tap(find.byType(PopupMenuButton<String>));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Supprimer'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Supprimer'));
      await tester.pumpAndSettle();
    });

    expect(catalogue, hasLength(1));
    expect(find.text('Exercise used in a programme'), findsOneWidget);
  });
}
