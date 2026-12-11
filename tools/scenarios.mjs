// 화면 = Figma 프레임 하나. url로 들어가서 steps(프로토타입처럼 누르기)를 한 뒤 찍어요.
// steps: { click: 선택자 } · { fill: [선택자, 값] } · { press: '키' } · { focus: 선택자 } · { wait: ms }
import orders from './scenarios/orders.mjs';
import login from './scenarios/login.mjs';
import owners from './scenarios/owners.mjs';
import stores from './scenarios/stores.mjs';
import menus from './scenarios/menus.mjs';
import dashboard from './scenarios/dashboard.mjs';
import schools from './scenarios/schools.mjs';
import secure from './scenarios/secure.mjs';
import settlement from './scenarios/settlement.mjs';
import members from './scenarios/members.mjs';
import admins from './scenarios/admins.mjs';
import policy from './scenarios/policy.mjs';
import round2 from './scenarios/round2.mjs';
export const SCENARIOS = [...login, ...dashboard, ...schools, ...secure, ...owners, ...stores, ...orders, ...settlement, ...members, ...admins, ...menus, ...policy, ...round2];
