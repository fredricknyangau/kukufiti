import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/core/config/app_config.dart';

void main() {
  test('AppConfig defaults to production API URL', () {
    expect(
      AppConfig.defaultProductionApiUrl,
      equals('https://kukufiti-backend.onrender.com/api/v1'),
    );
    expect(AppConfig.apiUrl, equals(AppConfig.defaultProductionApiUrl));
    expect(AppConfig.isUsingDefaultApiUrl, isFalse);
  });
}
