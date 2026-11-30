"""Check compiled iOS artifacts, not just source settings. No third-party modules."""
import argparse
import json
import plistlib
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate_bundle(app, simulator=False):
    app = Path(app)
    with (app / 'Info.plist').open('rb') as stream:
        info = plistlib.load(stream)
    require(info.get('CFBundleIdentifier') == 'com.pickleballteamflow.app', 'Wrong application')
    require(info.get('DTXcode') == '2720', 'Archive must use Xcode 27.2')
    require(info.get('DTXcodeBuild') == '27B52', 'Unexpected Xcode build')
    sdk = 'iphonesimulator27.2' if simulator else 'iphoneos27.2'
    require(info.get('DTSDKName') == sdk, f'Expected {sdk}')
    require(info.get('MinimumOSVersion') == '18.0', 'Minimum iOS must remain 18.0')
    require(set(info.get('UIDeviceFamily', [])) == {1, 2}, 'Preserve iPhone and iPad support')
    require(not info.get('UIRequiresFullScreen', False), 'Do not restrict resizable windows')
    require(info.get('UILaunchStoryboardName') == 'LaunchScreen', 'Missing launch configuration')
    require(bool(list(app.rglob('LaunchScreen.storyboardc'))), 'Missing compiled launch storyboard')
    require('UIMainStoryboardFile' not in info, 'SceneDelegate owns the window')
    manifest = info.get('UIApplicationSceneManifest', {})
    require(manifest.get('UIApplicationSupportsMultipleScenes') is False, 'Use one scene')
    scenes = manifest.get('UISceneConfigurations', {}).get('UIWindowSceneSessionRoleApplication', [])
    require(len(scenes) == 1, 'Expected one scene configuration')
    require(scenes[0].get('UISceneDelegateClassName', '').endswith('.SceneDelegate'), 'Wrong scene delegate')
    require('UISceneStoryboardFile' not in scenes[0], 'Do not create a second storyboard bridge')

    # SDK manifests must survive SPM packaging. Report declarations for human
    # review; their presence is not proof of privacy-policy compliance.
    privacy = []
    for path in sorted(app.rglob('PrivacyInfo.xcprivacy')):
        with path.open('rb') as stream:
            data = plistlib.load(stream)
        require(isinstance(data, dict), f'Invalid privacy manifest: {path}')
        privacy.append({'path': str(path.relative_to(app)), 'declarations': data})
    for framework in ('Capacitor.framework', 'Cordova.framework'):
        require(any(framework in Path(item['path']).parts for item in privacy),
                f'Missing privacy manifest in {framework}')
    return {'version': info.get('CFBundleShortVersionString'),
            'build': info.get('CFBundleVersion'), 'sdk': sdk,
            'minimumIOS': info['MinimumOSVersion'], 'privacyManifests': privacy}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('app', type=Path)
    parser.add_argument('--simulator', action='store_true')
    args = parser.parse_args()
    print(json.dumps(validate_bundle(args.app, args.simulator), indent=2))
