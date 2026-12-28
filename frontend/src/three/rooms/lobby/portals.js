import { addPortalDoor } from '../../common/roomHelpers';
import { addStyledGameDoor } from '../../common/gameDoorStyle.js';
import { styleMainLobbyDoor } from '../../common/mainLobbyDoorStyle.js';
import { addCompactGuideDesk } from '../../common/roomGuideDisplay.js';
import { addLobbyTutorialDisplay } from './tutorialDisplay.js';
import { lobbyGameEntrances, lobbyGameGuideDesks, lobbyTutorialDisplays } from './gameEntrances.js';

export function buildLobbyPortals(group) {
  for (const door of lobbyGameEntrances) {
    addStyledGameDoor(group, door, door.style);
  }
  for (const desk of lobbyGameGuideDesks) {
    addCompactGuideDesk(group, desk).userData.forceCollider = true;
  }
  for (const display of lobbyTutorialDisplays) addLobbyTutorialDisplay(group, display);
  const entrance = addPortalDoor(group, {
    pos: [0, 0, 12.82],
    rotY: Math.PI,
    title: 'ENTRANCE',
    subtitle: '카지노 입구 통로로 이동',
    accentColor: '#f5d78e',
    accentHex: 0xd4af37,
  });
  styleMainLobbyDoor(entrance);
}
