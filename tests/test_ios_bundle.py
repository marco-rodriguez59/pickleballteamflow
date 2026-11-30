import importlib.util
import plistlib
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('ios_bundle', Path(__file__).parents[1] / 'scripts/validate-ios-bundle.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class BundleValidationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.app = Path(self.temp.name) / 'App.app'
        self.app.mkdir()
        self.info = {
            'CFBundleIdentifier': 'com.pickleballteamflow.app',
            'DTXcode': '2720', 'DTXcodeBuild': '27B52', 'DTSDKName': 'iphoneos27.2',
            'MinimumOSVersion': '18.0', 'UIDeviceFamily': [1, 2],
            'UILaunchStoryboardName': 'LaunchScreen',
            'UIApplicationSceneManifest': {
                'UIApplicationSupportsMultipleScenes': False,
                'UISceneConfigurations': {'UIWindowSceneSessionRoleApplication': [
                    {'UISceneDelegateClassName': 'App.SceneDelegate'}]}}
        }
        (self.app / 'Base.lproj/LaunchScreen.storyboardc').mkdir(parents=True)
        for framework in ('Capacitor', 'Cordova'):
            directory = self.app / 'Frameworks' / f'{framework}.framework'
            directory.mkdir(parents=True)
            (directory / 'PrivacyInfo.xcprivacy').write_bytes(plistlib.dumps({'NSPrivacyTracking': False}))

    def validate(self, simulator=False):
        (self.app / 'Info.plist').write_bytes(plistlib.dumps(self.info))
        return module.validate_bundle(self.app, simulator)

    def test_valid_device_and_simulator(self):
        self.assertEqual(self.validate()['minimumIOS'], '18.0')
        self.info['DTSDKName'] = 'iphonesimulator27.2'
        self.assertEqual(self.validate(True)['sdk'], 'iphonesimulator27.2')

    def test_rejects_toolchain_or_support_drift(self):
        for key, value in [('DTSDKName', 'iphoneos27.3'), ('DTXcodeBuild', '27C1'),
                           ('DTXcode', '2730'), ('MinimumOSVersion', '27.0'),
                           ('UIDeviceFamily', [1]), ('UIRequiresFullScreen', True)]:
            with self.subTest(key=key):
                previous = dict(self.info)
                self.info[key] = value
                with self.assertRaises(ValueError):
                    self.validate()
                self.info = previous

    def test_rejects_missing_launch_resource(self):
        (self.app / 'Base.lproj/LaunchScreen.storyboardc').rmdir()
        with self.assertRaisesRegex(ValueError, 'compiled launch'):
            self.validate()

    def test_rejects_duplicate_bridge(self):
        scene = self.info['UIApplicationSceneManifest']['UISceneConfigurations']['UIWindowSceneSessionRoleApplication'][0]
        scene['UISceneStoryboardFile'] = 'Main'
        with self.assertRaisesRegex(ValueError, 'second storyboard'):
            self.validate()

    def test_rejects_missing_sdk_manifest(self):
        (self.app / 'Frameworks/Capacitor.framework/PrivacyInfo.xcprivacy').unlink()
        with self.assertRaisesRegex(ValueError, 'Capacitor.framework'):
            self.validate()

    def test_rejects_invalid_manifest(self):
        (self.app / 'Frameworks/Cordova.framework/PrivacyInfo.xcprivacy').write_text('invalid')
        with self.assertRaises(plistlib.InvalidFileException):
            self.validate()


if __name__ == '__main__':
    unittest.main()
