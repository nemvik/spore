import { HudLayout, hudPanelStart } from './ui/hud-layout';
import { objectiveNextMarkup } from './ui/objective';
import { CELL_ADAPTATIONS, canChooseCellAdaptation, activeCellAdaptation, type CellAdaptation } from './game/lineage-history';
import { cellAdaptationEditor, speciesInheritanceMarkup } from './ui/species-inheritance';
import { enableSpaceCore, applyCoreOrder, type CoreOrder } from './game/space-core';
import { enableSpaceDiscoveries, applyDiscoveryOrder, enterWormhole, type DiscoveryOrder } from './game/space-discoveries';
import { enableSpaceEvents, resumeColony } from './game/space-events';
import { enableSpaceWars, applyWarOrder, type WarOrder } from './game/space-war';
import { enableSpaceCombat, investigatePirates, fireSpacePulse, rescueShip } from './game/space-combat';
import { enableSpaceExpansion, applyExpansionOrder } from './game/space-expansion';
import type { ExpansionKind } from './game/space-expansion-types';
import type { EmpireId } from './game/space-empires-types';
import { enableSpaceOutfit, buyShipEquipment } from './game/space-outfit';
import { EQUIPMENT_IDS } from './game/space-outfit-content';
import type { ShipEquipment } from './game/space-outfit-types';
import { enableSpaceEmpires, applyEmpireOrder, type EmpireOrder } from './game/space-empires';
import { enableSpaceEconomy, applyEconomyOrder, type EconomyOrder } from './game/space-economy';
import { enableForeignEcology } from './game/space-ecology';
import { enableBiosphere, setClimateTool } from './game/space-biosphere';
import type { ClimateTool } from './game/space-climate';
import type { HabitatBand } from './game/space-biosphere-types';
import { enableSpace, inSpace, buildShip, launchShip, changeSpaceScale } from './game/space';
import { enableExpedition, jumpToSystem, useSpecimenTool, foreignSpecimenTargets } from './game/space-expedition';
import type { ShipCreation } from './game/ship-library';
import { readShipLibrary } from './game/ship-library';
import { ShipStudio } from './ui/ships';
import { ShipPreview } from './render/ship-preview';
import { SpaceRenderer } from './render/space';
import { spaceDock, spaceHud, spaceStatus, spaceJournal, SPACE_HELP } from './ui/space';
import './ui/space.css';
import { enableMobilization } from './game/mobilization';
import { inCommerce } from './game/commerce';
import { commerceAction, commerceHud, commerceStatus, resetCommerceOffer } from './ui/commerce';
import { CommerceRenderer } from './render/commerce';
import { atSea, boatQuote, buyBoat, seaCommand } from './game/maritime';
import { seaPanel, sailingHud, sailingStatus, seaAction, resetSeaOffer } from './ui/maritime';
import { MaritimeRenderer } from './render/maritime';
import { conversionAction, conversionMarkup, resetConversionOffer } from './ui/conversion';
import { incomingMarkup } from './ui/defense';
import { tradeAction, tradeMarkup, resetTradeOffer } from './ui/trade';
import { ownerName } from './game/states';
import { militaryMarkup } from './ui/military';
import { deployMachine, militaryOrder } from './game/military';
import { statesMarkup } from './ui/states';
import { enableStates } from './game/states';
import { BuildingStudio } from './ui/buildings';
import { BuildingPreview } from './render/building-preview';
import './ui/buildings.css';
import { cityAt, foundCity, selectCity, enterCity } from './game/cities';
import { updateCityFounding } from './ui/cities';
import { planningCity } from './ui/city-plan';
import { cityBlueprint, cityEconomyAction, updateCityEconomy, cityDesignKind, chooseCityAppearance } from './ui/city-economy';
import { locationGeography, planetAtlas } from './game/planet-geography';
import { navigation, activeField, campaignWorld, openAtlas, enterField, returnHome, surveyField } from './game/planet-travel';
import { constrainAtlasCamera } from './ui/atlas-chart';
import { atlasMarkup, bindAtlas, travelHud, fieldStatus } from './ui/planet-travel';
import { PlanetFieldRenderer } from './render/planet-field';
import './ui/planet-travel.css';
import { enableHomePlanet } from './game/home-planet';
import { campaignHeading } from './ui/home-planet';
import './ui/home-planet.css';
import { electChief, chiefMember, startChiefCouncil, cancelChiefCouncil } from './game/tribe-chief';
import { ChiefObserver } from './render/chief';
import { startDomestication, cancelDomestication, assignAnimalCaretaker, orderDomesticAnimal, releaseDomesticAnimal } from './game/tribe-domestication';
import { DomesticationObserver } from './render/domestication';
import { startMusic, answerMusic, cancelMusic, type Instrument } from './game/tribe-music';
import { syncMarkup } from './ui/sync-markup';
import { CultureEditor } from './ui/culture';
import { serializeOutfit } from './game/culture';
import './ui/culture.css';
import { enableNeighbourSocieties } from './game/tribe-society';
import { lineageHistoryMarkup } from './ui/lineage-history';
import { enableLineageHistory } from './game/lineage-history';
import { coastalCameraZoom } from './game/camera';
import { activeCell, cellScale, cellCameraZoom, cellTier } from './game/cell-growth';
import { ForagingControls } from './ui/foraging';
import { cellGuide, cellHud } from './ui/cell-growth';
import { CellOverlay, cellGuideToggle, guideBodyEditor, refreshBodyEditorGuide } from './ui/cell-overlay';
import { buildNpcDesigns, generatedNpcGenome, worldSpecies } from './game/npc-genome';
import { CREATURE_FILE_LIMIT, creationGenomeErrors, readCreatureLibrary, importCreation, saveCreation, deleteCreation, serializeCreation, type CreatureCreation } from './game/creature-library';
import { creatureLibraryMarkup } from './ui/creature-library';
import './ui/creature-library.css';
import { VEHICLE_FILE_LIMIT, readVehicleLibrary, saveVehicleCreation, importVehicleCreation, serializeVehicleCreation, deleteVehicleCreation, type VehicleCreation } from './game/vehicle-library';
import { vehicleLibraryMarkup, carrierName } from './ui/vehicle-library';
import { cancelNestMigration, discoveryDescription, discoveryState, inspectRemains, partDiscovered, reproductionProblem, settleNestMigration, startNestMigration } from './game/creature-discovery';
import { discoveryJournal } from './ui/creature-discovery';
import { activeCreatureStage, dismissPack, encounterTarget, reconcileNest, speciesActionAvailability } from './game/creature-stage';
import { COMBAT_ACTIONS, SOCIAL_ACTIONS, type SpeciesAction } from './game/creature-stage-types';
import { creatureStageEnding, creatureTargetMarkup, creatureStageMarkup, creatureStageControlsMarkup, syncCreatureStageMarkup, creatureRecruitment } from './ui/creature-stage';
import { journeyGuide } from './ui/journey-guide';
import { oxygenGuidance } from './ui/oxygen';
import { creatureActionAvailability, emptyCreatureActions } from './game/creature-actions';
import { creatureCapabilities, queryCreatureBite } from './game/creature-capabilities';
import { creatureSupport } from './game/creature-motion';
import { WORLD_BOUND } from './game/world';
import { applyMantleLook, varyMantle, mantleLooksMarkup, creatureAbilityRows, creatureEditChanged, createCreaturePreviewCache, beginCreatureEdit, finishCreatureEdit, undoCreatureEdit, redoCreatureEdit, editCreatureSkeleton, createCreatureIds, insertCreatureSpine, removeCreatureSpine, insertCreatureJoint, removeCreatureJoint, canAddCreaturePart, defaultCreatureLimb, type CreatureEditState, type CreatureSelection } from './ui/creature-editor';
import { CREATURE_COPY as CC } from './ui/creature-copy.cs';
import { creaturePartInvestment, upgradeCreatureGenome } from './game/creature-body';
import { CREATURE_ADAPTATIONS } from './game/adaptation-catalog';
import type { CreatureDrag, CreatureHandle } from './render/creature-handles';
import { BODY_PRESETS, neutralSpine, spineIndex } from './game/body-shape';
import { bodyShapeMarkup, spineSelector } from './ui/body-shape';
import { planetHudMarkup } from './ui/planet';
import './ui/planet.css';
import { activePlanet, planetVehicle, planetSampleTargets, atPlanetBase, selectPlanetVehicle, togglePlanetTool, samplePlanetLife, preparePlanetNursery, introducePlanetLife, removePlanetLife, retirePlanetVehicle } from './game/planet';
import { PLANET_COPY } from './game/planet-copy.cs';
import { machineHudMarkup } from './ui/machines';
import { fromGenome, toGenome, cloneBlueprint, initialVehicle, vehicleStats, quoteVehicle, vehiclePart, VEHICLE_PARTS, type Blueprint, editableBoat, constructionParts, constructionPartAllowed, validateConstruction, vehicleCost, type VehicleConstruction, type SeaPartId, type SeaPart, type VehicleBlueprint, type VehiclePartId, type VehicleCategory, type Carrier } from './game/blueprint';
import { activeMachines, buildMachine, issueMachineOrder, stopMachines, repairMachines, retireMachine, machineHome, machineEconomyStranded } from './game/machines';
import { MACHINE_COPY } from './game/machine-copy.cs';
import './ui/styles.css';
import './ui/passage.css';
import { Passage, passages, type PassageKind } from './render/passage';
import { mainMenuMarkup, saveMenuMarkup } from './ui/menu';
import { SAVE_ERRORS } from './game/errors.cs';
import { dialogKeydown, focusDialog } from './ui/dialog';
import { playerHelp, type PlayContext } from './ui/player-help';
import './ui/tribe.css';
import './ui/interface.css';
import './ui/gameplay-polish.css';
import './ui/creature-relations.css';
import './ui/creature-compact.css';
import './ui/tribe-compact.css';
import './ui/machine-compact.css';
import './ui/space-compact.css';
import './ui/star-route.css';
import { plotCourse, plottedCourse } from './ui/star-route';
import './ui/tidal.css';
import './ui/atlas-chart.css';
import './ui/cell-guide.css';
import { tribeHudMarkup, type TribeBuildChoice } from './ui/tribe';
import { activeTribe, tribeHome, issueTribeOrder, stopTribeUnits, recruitTribeMember, buildTribeHut, equipTribeUnits, useTribeAbility, type TribeAction } from './game/tribe';
import { TRIBE_COPY } from './game/tribe-copy.cs';
import type { ToolId } from './game/era-types';
import { commandGroup, unitSelection } from './ui/command-groups';
import { dispatchIdle, moveInFormation, roster, trimOrders } from './game/command-plan';
import { Planning } from './ui/planning';
import { FieldCamera, cameraButton } from './ui/field-camera';
import './ui/field-camera.css';
import './ui/planning.css';
import './ui/command-guide.css';
import { closeCommandMenus, highlightCommand } from './ui/command-guide';
import './ui/command-groups.css';
import './ui/currents.css';
import './ui/path-overlay.css';
import { restorationGoal } from './ui/restoration';
import { Wayfinder } from './ui/wayfinder';
import { PathOverlay } from './ui/path-overlay';
import { deviceStorage } from './ui/device-storage';
import { CurrentChallenge } from './ui/currents';
import { currentTrack } from './game/currents';
import type { CommandUnitRef } from './render/command-picking';
import { controlModelFor, worldStageFor } from './game/stage';
import { ERA_COPY } from './game/era-copy.cs';
import { EMPTY_INPUT } from './game/types';
import { COPY } from './ui/copy.cs';
import { hideObsoleteFeedToast } from './ui/feed-toast';
import { motherContext } from './ui/journey-context';
import { SELECTION_COPY } from './game/selection-copy.cs';
import { PROGRESSION_COPY } from './game/progression-copy.cs';
import { ECOLOGY_COPY } from './ui/ecology-copy.cs';
import { canopyGuidance } from './game/canopy-guidance';
import { terraceGuidance } from './game/terrace-guidance';
import { rootCarrier, rootlet, ROOT_DISPERSAL_COPY } from './game/root-dispersal';
import { journeyHint, activeSites, plantedStatus, journeyRequirements, offerReefRation } from './game/journey';
import { quoteJourneyEvolution } from './game/journey-evolution';
import { JOURNEY_COPY, SITE_STORIES, siteOutcome } from './game/journey-content';
import { INTERACTION_COPY, EDITOR_PREVIEW_COPY, JOURNEY_UI_COPY } from './ui/interaction.cs';
import { InputLatch, FixedStepClock } from './game/input-clock';
import { feedTarget, bondTarget, tendTarget, primaryInteraction, type InteractionTarget } from './game/interactions';
import { functionalProfile } from './game/genome';
import { locomotionProfile } from './game/physiology';
import { reefWater } from './game/journey-network';
import { reefBodyProfile } from './game/reef-body';
import { reefBodyEnabled, reefFilterControl, reefOxygenTrend, reefBodyComparisonMarkup, REEF_ADAPTATION_COPY } from './ui/reef-body';
import type { GameState, Genome, Part, AdaptationId, Settings, Input, Category, FeedSelection, Vec3 } from './game/types';
import { createGame, makeCheckpoint, continueToTribeEra, continueToMachinesEra, continueToPlanetEra, awaitingPlanetVictory, foundTribeFromPreview, canReturnToCoast, returnToCoast, awaitingOrganismVictory, step, summary, nearNest, evolve, senseRange, transitionRequirements, transitionStatus, tryTransition, recoverGeneration, announce, statsFor, fieldProgress } from './game/simulation';
import { ADAPTATIONS, cloneGenome, getAdaptation, validateMutation, validateGenome, has, computeStats } from './game/genome';
import { CHAPTERS, FOOD_LABEL, speciesById, SPECIES } from './game/content';
import { groundHeight, horizontalDistance, distance, clamp } from './game/random';
import { saveGame, loadGame, loadGames, deleteGame, serializeGame, parseGame } from './game/persistence';
import { GameRenderer } from './render/renderer';
import { CreaturePreviewSession, creaturePreviewTarget, PREVIEW_ENVIRONMENT } from './ui/creature-preview';
import { SoundDirection, sitePan } from './render/sound-direction';
import { Soundscape, CreatureCommunicationObserver, MusicObserver } from './render/audio';
const root=document.querySelector<HTMLDivElement>('#app')!;
const ui=document.createElement('div');ui.id='ui';
const {storage:localStore,blocked:storageBlocked}=deviceStorage(window);
const challenge = new CurrentChallenge(localStore);
const wayfinder = new Wayfinder();
const planning = new Planning();
const fieldCamera = new FieldCamera();
const bearings = new PathOverlay();
const hudLayout=new HudLayout(localStore);hudLayout.attach(ui);
let state:GameState=createGame(481516,false,true,true),mode:'menu'|'game'|'passage'|'editor'|'lens'|'album'|'pause'|'journal'|'saves'|'help'|'death'|'won'|'library'|'culture'|'buildings'|'vehicles'|'ships'='menu';
let shipStudio:ShipStudio|null=null,shipPreview:ShipPreview|null=null;
let shipImportSerial=0;
let saveImportSerial=0;
let shipReturn:'menu'|'pause'|'game'='menu';
let shipOffer:{state:GameState;creation:ShipCreation}|null=null;
function shipsUI(){if(!shipStudio)return;syncMarkup(ui,shipStudio.markup());ui.querySelectorAll<HTMLInputElement>('[data-ship]').forEach(input=>{input.value=input.getAttribute('value')??'';});}
let buildingStudio:BuildingStudio|null=null,buildingPreview:BuildingPreview|null=null;
let buildingTarget:number|undefined;
let buildingReturn:'menu'|'game'|'pause'='menu';
function buildingsUI(){if(!buildingStudio)return;syncMarkup(ui,buildingStudio.markup());ui.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-building]').forEach(el=>{if(el instanceof HTMLInputElement)el.value=el.getAttribute('value')??'';else el.value=el.querySelector('option[selected]')?.getAttribute('value')??'';});}
function openBuildings(target?:string){const c=cityAt(state);buildingReturn=mode==='game'?'game':mode==='pause'?'pause':'menu';buildingTarget=target&&target!=='build'?Number(target):undefined;const b=c?.economy?.buildings.find(b=>b.id===buildingTarget);buildingStudio=new BuildingStudio(localStore,target?(b?.kind??cityDesignKind(state)):undefined,b?.appearance);switchMode('buildings');ui.querySelector<HTMLButtonElement>('button')?.focus();}
let libraryEditing: { original?: CreatureCreation; baseline: Genome; description: string } | null = null;
let libraryEntries: CreatureCreation[] = [];
let vehicleEntries:VehicleCreation[]=[];
let vehicleEditing:{original?:VehicleCreation;description:string}|null=null;
let vehicleLibraryBuild=false;
let vehicleImportSerial=0;
let culturalEditor: CultureEditor | null = null;
function culturalUI(){if(culturalEditor){graphics.culturePreview={design:culturalEditor.draft,tool:culturalEditor.tool};ui.innerHTML=culturalEditor.markup();}}
function openCulture(){if(!currentTribe())return;culturalEditor=new CultureEditor(state,selectedMembers());graphics.previewStage=2;graphics.creaturePreview=null;graphics.creatureConstruction=false;graphics.editorAnatomy=undefined;graphics.editorCapabilities=undefined;graphics.selectedPart=null;graphics.selectedSpine=null;graphics.editorZoom=11;graphics.editorYaw=.7;graphics.editorPitch=.2;graphics.previewMode='idle';switchMode('culture');}
function downloadOutfit(){if(!culturalEditor)return;const url=URL.createObjectURL(new Blob([serializeOutfit(culturalEditor.draft)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='lumavora-sestava.json';try{a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}}
let returnMode:'menu'|'game'='menu';let modalError='';let draft:Blueprint=fromGenome(state.player.genome),selected:string|null=null,category:Category|VehicleCategory|'all'='all';let undo:Blueprint[]=[],redo:Blueprint[]=[];let partSerial=0;let editorMessage='';let autoSaveTick=0;let lastEventId=-1;
let feedSelection:FeedSelection|null=null,selectionWorld:GameState['world']|null=null;
let selectedSpine=3,editingBody=true;
let creatureEdit:CreatureEditState={draft:cloneGenome(state.player.genome),selection:null,undo:[],redo:[],before:null};
const creatureIds=createCreatureIds();
const deriveCreaturePreview=createCreaturePreviewCache();
const creatureTrial=new CreaturePreviewSession();
const musicObserver=new MusicObserver();
const domesticationObserver=new DomesticationObserver();
let animalsOpen=false,chiefOpen=false;
const chiefObserver=new ChiefObserver();
const previewVoice=new CreatureCommunicationObserver(),worldVoice=new CreatureCommunicationObserver();
function creaturePreview(){
 const value=deriveCreaturePreview(creatureEdit.draft);
 graphics.editorAnatomy=value.anatomy;graphics.editorCapabilities=value.capabilities;
 if(value.genome.version===2&&value.anatomy){
  creatureTrial.sync(value.genome,value.revision,value.anatomy);
  previewVoice.observe(creatureTrial.preview!.genome,creatureTrial.preview!.runtime.actions.communicationSerial,value.anatomy);
 }else{creatureTrial.clear();graphics.creaturePreview=null;}
 return value;
}
let skeletonMode=false,creaturePanel:'body'|'parts'|'skin'='body',creatureView:'build'|'try'='build';
let creatureGesture:{handle:CreatureHandle;drag:CreatureDrag;source:Genome}|null=null;
let editorValuesDirty=false;
const creatureAvailable=()=>!!(libraryEditing||state.stage===2)&&draft.kind==='organism';
const editorHasPart=(kind:AdaptationId)=>!!libraryEditing||partDiscovered(state,kind);
const editorLimitStage=()=>vehicleEditing?4:libraryEditing?2:state.stage;
const historyUndo=()=>draft.kind==='organism'?creatureEdit.undo:undo;
const historyRedo=()=>draft.kind==='organism'?creatureEdit.redo:redo;
function syncCreatureDraft(){if(draft.kind==='organism')creatureEdit.draft=toGenome(draft);}
function installCreatureDraft(resetLegacyControls=true){draft=fromGenome(creatureEdit.draft);if(resetLegacyControls&&draft.version===1)skeletonMode=false;selected=draft.parts.some(p=>p.id===selected)?selected:draft.parts.at(-1)?.id??null;}
function finishCreatureGesture(cancel=false){if(!creatureGesture&&!draggingPart)return;creatureGesture=null;if(draft.kind==='organism'){syncCreatureDraft();finishCreatureEdit(creatureEdit,cancel);installCreatureDraft(false);}draggingPart=false;movingPointer=false;}

let oxygenReading:{world:GameState['world'];rate:number}|null=null;
const creatureLand=()=>state.stage===2&&state.player.genome.version===2;
const spaceGraphics=new SpaceRenderer();let spaceSelected:string|null=null;let spaceBand:HabitatBand=1;
const seaGraphics=new MaritimeRenderer();
const commerceGraphics=new CommerceRenderer();
const control=()=>inSpace(state)||inCommerce(state)||atSea(state)||activeField(state)?'body':controlModelFor(state.stage);
const currentTribe=()=>!activeField(state)&&state.stage===3?activeTribe(state):null;
const currentPlanet=()=>!inSpace(state)&&!activeField(state)&&state.stage===5?activePlanet(state):null;
const currentMachines=()=>!activeField(state)&&state.stage===4?activeMachines(state):null;
function currentFeedSelection(){if(control()!=='body'){feedSelection=null;return null;}if(selectionWorld!==state.world){selectionWorld=state.world;feedSelection=null;}return feedSelection;}
type EditorValueInput=HTMLInputElement|HTMLSelectElement;
let editorValueEdit:{input:EditorValueInput;before:Blueprint|null}|null=null;
let editorRangePointer:HTMLInputElement|null=null;
const defaults:Settings={master:.65,ambience:.55,effects:.65,muted:false,quality:'medium',sensitivity:1,reducedMotion:false,reefAssist:true};
let settings={...defaults};try{const raw=JSON.parse(localStore.getItem('lumavora:settings')||'{}');for(const key of ['master','ambience','effects','sensitivity'] as const)if(typeof raw[key]==='number'&&Number.isFinite(raw[key]))settings[key]=clamp(raw[key],key==='sensitivity'?.3:0,key==='sensitivity'?2:1);if(['low','medium','high'].includes(raw.quality))settings.quality=raw.quality;settings.muted=raw.muted===true;settings.reducedMotion=raw.reducedMotion===true;settings.reefAssist=raw.reefAssist!==false;}catch{}
function syncDisplayPreferences() {
 ui.toggleAttribute('data-still', settings.reducedMotion);
 ui.toggleAttribute('data-low', settings.quality === 'low');
}
syncDisplayPreferences();
let graphics:GameRenderer;
try{graphics=new GameRenderer(root,settings);}catch(error){root.innerHTML=`<div class="loading"><div><h2>${COPY.webglTitle}</h2><p>${COPY.webglHelp}</p></div></div>`;throw error;}
const fieldGraphics=new PlanetFieldRenderer();
root.append(ui);const audio=new Soundscape(settings);
const direction=new SoundDirection(audio);
let titleMusic = false;
audio.pause(true);

function syncSound() {
 const menu = mode === 'menu';
 const silent = document.hidden || (menu ? !titleMusic : !['game','passage','editor','culture','buildings','ships','won','death'].includes(mode)||mode==='passage'&&filmBlurred);
 if (silent) audio.pause(true);
 if (!silent) {
  if (menu) audio.stage(0);
  else direction.enter(state);
  audio.view(menu ? 'title' : mode === 'won'||mode==='passage' ? 'arrival' : mode === 'death' ? 'danger' : mode === 'game' ? 'explore' : 'workshop');
  audio.pause(false);
 }
}
addEventListener('pagehide',e=>{if(e.persisted)audio.pause(true);else audio.dispose();});
addEventListener('pageshow',e=>{if(e.persisted)syncSound();});

const keys=new Set<string>();const foraging=new ForagingControls();const interactionInput=new InputLatch();const simulationClock=new FixedStepClock();let pointerPump=false;let movingPointer=false,draggingPart=false,pointerButton=0,lastPointer={x:0,y:0},pointerTravel=0;
const selectionBox=document.createElement('div');selectionBox.id='command-selection';root.append(selectionBox);
let planetMap=false;
let returnNotice:{state:GameState;time:number;text:string}|null=null;
let speciesSelectionNotice='';
let speciesCombat=false,pendingSpeciesAction:SpeciesAction|undefined,speciesMarkup='',speciesControlsMarkup='';
let commandStart={x:0,y:0},buildChoice:TribeBuildChoice|null=null,tribeMarkup='',uiPointerHeld=false;
const selectedMachines=()=>graphics.commandSelection.filter(u=>u.kind==='machine').map(u=>u.id);
const selectedMembers=()=>graphics.commandSelection.filter(u=>u.kind==='member').map(u=>u.id);
function reefAssisted(){return state.stage===1&&!state.journey.legacy&&!challenge.run&&settings.reefAssist!==false;}
function fixedWaterView(){return state.stage===0&&!challenge.run||reefAssisted();}
function alignWaterView(){
 if(fixedWaterView()){graphics.yaw=0;graphics.pitch=state.stage===0?.55:1.12;}
}
function resetCommands(){spaceSelected=null;spaceBand=1;planning.clear();challenge.close();wayfinder.reset();if(state.stage<=2){graphics.yaw=0;graphics.pitch=.55;graphics.zoom=25;alignWaterView();}speciesSelectionNotice='';resetSeaOffer();resetTradeOffer();resetCommerceOffer();resetConversionOffer();chiefOpen=false;animalsOpen=false;speciesCombat=false;pendingSpeciesAction=undefined;planetMap=false;graphics.planetFocus=1;if(control()==='vehicle'){graphics.zoom=32;graphics.pitch=.78;}if(control()==='command')graphics.zoom=40;graphics.commandSelection=[];graphics.commandFocus=null;buildChoice=null;selectionBox.style.display='none';tribeMarkup='';}
function selectCreature(selection:FeedSelection|null,notice='') {
 wayfinder.select();
 selectionWorld=state.world;feedSelection=selection;speciesSelectionNotice=notice;pendingSpeciesAction=undefined;
 const life=activeCreatureStage(state);
 if(life?.encounter&&(selection?.kind!=='creature'||selection.id!==life.encounter.target))life.encounter=null;
 updateHud();
}
function selectUnits(units:CommandUnitRef[],append=false,toggle=false){
 if(units.length)audio.play('select');
 graphics.commandSelection=unitSelection(graphics.commandSelection,units,append,toggle);
 updateHud();
}
function moveSelection(ids:number[],pos:Vec3,append:boolean){
 if(planning.active&&ids.length>1)return moveInFormation(state,ids,pos,graphics.yaw,planning.shape,append);
 const issue=currentTribe()?issueTribeOrder:issueMachineOrder;
 return issue(state,ids,'move',{kind:'point',pos},append);
}
function useSquad(key:string, shift:boolean){
 if(control()!=='command'||activeField(state)||navigation(state)?.mode==='global'||(!currentTribe()&&!currentMachines()))return;
 const result=commandGroup(state,currentTribe()?selectedMembers():selectedMachines(),key,shift);
 if(result.focus)graphics.focusCommand(result.focus);
 if(result.selection){buildChoice=null;selectUnits(result.selection);}
 else if(result.message){
  updateHud();
  const status=ui.querySelector<HTMLElement>('.squad-status');
  if(status){status.textContent=result.message;setTimeout(()=>{if(status.textContent===result.message)status.textContent='';},1600);}
 }
 if(!result.selection && result.message)audio.play('click');
}
function commandResult(result:TribeAction,accepted:'build'|'command'='command'){
 if(!currentTribe()?.music?.active)audio.play(result.ok?accepted:'reject');
 audio.voice(chiefObserver.observe(state));audio.voice(domesticationObserver.observe(state));audio.voice(musicObserver.observe(state));if(result.message)announce(state,result.message);updateHud();}
const manualTime=import.meta.env.DEV&&new URLSearchParams(location.search).has('test');
const escape=(s:unknown)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const pct=(n:number)=>`${clamp(n,0,100).toFixed(0)}%`;
const glyphs:Record<AdaptationId|VehiclePartId|SeaPartId,string>={flagellum:'〰',fins:'⋈',tail:'⌁',legs:'⋔',arms:'⌁',jet:'◉',filter:'❋',jaw:'⋏',proboscis:'⤴',eyes:'◎',antenna:'⋎',sonar:'◌',shell:'⬡',spines:'✧',toxin:'⁙',gills:'≋',lungs:'♧',bladder:'◍',reservoir:'◇',chloroplast:'❧',symbiote:'∞',recycler:'⟳',hull:'⬡',cabin:'▣',tracks:'▰',rotor:'✣',drill:'↧',seeder:'✺',cannon:'↟',broadcast:'◉',armor:'▱',propeller:'✣'};
const categoryLabels:Record<Category|'all',string>={all:COPY.all,movement:COPY.movement,feeding:COPY.food,senses:COPY.senses,defense:COPY.defense,metabolism:COPY.environment,symbiosis:COPY.symbiosis};
function brand(){return `<div class="brand"><span class="sigil">·</span><div>LUMAVORA<small>${COPY.brandSubtitle}</small></div></div>`;}
function button(action:string,label:string,primary=false,extra=''){return `<button class="${primary?'primary':'secondary'}" data-action="${action}" ${extra}>${label}</button>`;}
function settingsMarkup(){return `${hudLayout.settingsMarkup()}<div class="settings-row"><span>${COPY.quality}</span><select data-setting="quality"><option value="low" ${settings.quality==='low'?'selected':''}>${COPY.qualityLow}</option><option value="medium" ${settings.quality==='medium'?'selected':''}>${COPY.qualityMedium}</option><option value="high" ${settings.quality==='high'?'selected':''}>${COPY.qualityHigh}</option></select></div>${(['master','ambience','effects','sensitivity'] as const).map((s,i)=>`<label class="settings-row"><span>${[COPY.volumeMaster,COPY.volumeAmbience,COPY.volumeEffects,COPY.cameraSensitivity][i]}</span><input aria-label="${s}" data-setting="${s}" type="range" min="${s==='sensitivity'?.3:0}" max="${s==='sensitivity'?2:1}" step=".05" value="${settings[s]}"></label>`).join('')}<label class="row tiny"><input type="checkbox" data-setting="muted" ${settings.muted?'checked':''}>${COPY.mute}</label><label class="row tiny" style="margin-top:12px"><input type="checkbox" data-setting="reducedMotion" ${settings.reducedMotion?'checked':''}>${COPY.reducedMotion}</label><label class="row tiny" style="margin-top:12px"><input type="checkbox" data-setting="reefAssist" ${settings.reefAssist!==false?'checked':''}>Útes · pohled shora a automatická hloubka při plavání k cíli</label>`;}
addEventListener('pointermove',event=>{
 if(mode==='menu'&&!settings.reducedMotion)graphics.aimPortrait(event.clientX/innerWidth-.5,.5-event.clientY/innerHeight);
});
function updateThemeButton(){
 const button=ui.querySelector<HTMLButtonElement>('[data-action="theme"]');
 if(!button)return;
 const quiet = settings.muted || !settings.master || !settings.ambience;
 button.setAttribute('aria-pressed',String(!quiet && titleMusic));
 button.title=quiet?'Nastavit hlasitost hudby':titleMusic?'Zastavit úvodní motiv':'Přehrát úvodní motiv';
 button.setAttribute('aria-label',button.title);
}
function menu(){ui.innerHTML=mainMenuMarkup(loadGames(),brand(),modalError,storageBlocked);updateThemeButton();}
let cellOverlay: CellOverlay | null = null;
function hud(){cellOverlay=null;renderHud();hudLayout.apply(ui);refreshDestinations();}
function refreshDestinations(){
 const toolbar=ui.querySelector('.toolbar');
 if(toolbar){
  const showCamera=!activeCell(state)||cellTier(state)>=1;
  const camera=toolbar.querySelector('.camera-button');
  if(!showCamera)camera?.remove();
  else if(!camera)toolbar.insertAdjacentHTML('beforeend',cameraButton());
 }
 planning.update(ui,state,currentTribe()?selectedMembers():selectedMachines());
 if(roster(state))highlightCommand(ui,planning.active);
 challenge.update(ui,state,graphics.yaw,settings.reducedMotion);
 const busy=!!challenge.run||planetMap||planning.active&&!!activeField(state);
 if(busy){wayfinder.release();bearings.clear(ui);return;}
 const goal=wayfinder.refresh(state,{selection:currentFeedSelection(),specimen:spaceSelected,biome:graphics.planetFocus,fighting:speciesCombat});
 if(goal?.restoration&&wayfinder.visible)graphics.planetFocus=goal.restoration.focus;
 if(!uiPointerHeld||!goal)bearings.update(ui,state,wayfinder,graphics.yaw,hudLayout.cellGuideEnabled,reefAssisted());
}
function positionGuidance(){
 if(mode!=='game')return;
 if(planning.active)planning.draw(state,graphics,!!buildChoice);
 cellOverlay?.position(graphics.camera,state);
 bearings.position(inSpace(state)?spaceGraphics.camera:activeField(state)?fieldGraphics.camera:graphics.camera,wayfinder);
}
function renderHud(){
 ui.toggleAttribute('data-cell', !!activeCell(state));
 if(inSpace(state)){ui.innerHTML=spaceHud(state,spaceSelected,spaceBand);return;}if(navigation(state)?.mode==='global'){ui.innerHTML=atlasMarkup(state);bindAtlas(ui,state);return;}if(inCommerce(state)){ui.innerHTML=commerceHud(state);return;}if(atSea(state)){ui.innerHTML=sailingHud(state);return;}if(activeField(state)){ui.innerHTML=travelHud(state);return;}speciesMarkup='';speciesControlsMarkup='';if(control()!=='body'){eraHud();return;}ui.innerHTML=`<div class="hud-vignette"></div><header class="topbar">${brand()}${campaignHeading(state)}<div class="toolbar"><button class="icon-btn" data-action="journal" title="${COPY.journalShortcut}">☷</button><button class="icon-btn" data-action="save" title="${COPY.saveLineage}">↓</button><button class="icon-btn" data-action="pause" title="${COPY.pauseShortcut}">Ⅱ</button></div></header><div class="biome-title"><div class="eyebrow" id="biome-kicker">${COPY.livingWorld}</div><h3 id="biome-name">${COPY.nursery}</h3><div class="sub" id="biome-sub">${COPY.nurserySubtitle}</div></div>${hudPanelStart('organism-objective',state.journey.legacy?(state.stage===2?COPY.droughtObjective:COPY.evolutionObjective):JOURNEY_COPY.title[worldStageFor(state.stage)],'objective panel','','journey-title')}${activeCreatureStage(state)?'<div id="requirements"></div>':`<div id="objective-next"></div>${hudPanelStart('objective-details','Podrobnosti','hud-goal-details')}<div id="requirements"></div>`}<button class="secondary wide" style="margin-top:12px;padding:10px 12px" data-action="journal">${COPY.journal} <span>↗</span></button>${activeCreatureStage(state)?'':'</details>'}</details>${hudPanelStart('organism-vitals','Tělo a zásoby','vitals panel')}<div class="vitals-name"><strong id="organism-name"></strong><span id="generation"></span></div><div class="row spread"><span class="eyebrow">${COPY.dnaHeading}</span><span class="dna-number" id="dna"></span></div>${['health','energy','oxygen','moisture'].map((id,i)=>`<div id="${id}-wrap"><div class="meter-label"><span>${[COPY.vitality,COPY.energy,'ZÁSOBA DECHU',COPY.moisture][i]}</span><span id="${id}-value"></span></div><div class="meter ${id}"><i id="${id}-bar"></i></div></div>`).join('')}<div class="oxygen-help tiny" id="oxygen-help" hidden></div><div class="tiny" id="depth-status" style="margin-top:8px"></div><div class="tiny" id="reef-body-status" hidden style="margin-top:6px;line-height:1.5"></div><div class="tiny" id="bond-status" style="margin-top:12px"></div></details><div class="compass"><svg id="radar" viewBox="0 0 180 180" aria-label="${COPY.worldMap}"></svg><div class="caption">${COPY.mapLegend}<br>${SELECTION_COPY.hud}</div></div><div id="journey-source-label" class="journey-source-label" hidden></div><div id="interaction" class="interaction-hint"></div><div id="species-controls" class="species-controls panel"></div><div id="toast" class="toast" hidden></div><nav class="actions">${[['feed','␣',COPY.food],['bond','R',COPY.bond],['tend','T',state.journey.legacy?COPY.restore:JOURNEY_UI_COPY.life],...(!state.journey.legacy?[['offer','E',JOURNEY_UI_COPY.offer]]:[]),['pulse','X',activeCellAdaptation(state)?CELL_ADAPTATIONS[activeCellAdaptation(state)!].name:COPY.pulse],...(creatureLand()?[['jump','Q',COPY.jump],['communicate','V',activeCreatureStage(state)?'Setkání':COPY.voice]]:activeCreatureStage(state)?[['communicate','V','Setkání']]:[]),['editor','Tab',COPY.evolution],['gate','G',COPY.passage]].map(([action,key,label])=>`<button class="action" data-action="${action}" title="${label}"><kbd>${key}</kbd>${label}</button>`).join('')}</nav>`;
 if (activeCell(state) || state.stage===1 && !state.journey.legacy || activeCreatureStage(state)) {
  ui.querySelector('.toolbar')!.insertAdjacentHTML('afterbegin', cellGuideToggle(hudLayout.cellGuideEnabled));
  if (activeCell(state) && hudLayout.cellGuideEnabled) cellOverlay = new CellOverlay(ui, settings.reducedMotion);
 }
 updateHud();
}
/** Active eras share the inherited coast and keep selection outside saved state. */
function eraHud(){
 ui.innerHTML=`<div class="hud-vignette"></div><header class="topbar">${brand()}${campaignHeading(state)}<div class="toolbar"><button class="icon-btn" data-action="journal" title="${COPY.journalShortcut}">☷</button><button class="icon-btn" data-action="save" title="${COPY.saveLineage}">↓</button><button class="icon-btn" data-action="pause" title="${COPY.pauseShortcut}">Ⅱ</button></div></header>${currentTribe()||currentMachines()||currentPlanet()?'<div id="tribe-hud"></div>':`<aside class="objective panel"><div class="eyebrow">${ERA_COPY.preview}</div><h3>${CHAPTERS[state.stage].title}</h3><p>${ERA_COPY.previewHelp}</p><p class="tiny">${ERA_COPY.cameraHelp}</p>${canReturnToCoast(state)?button('found-tribe',TRIBE_COPY.enter,true)+button('return-coast',ERA_COPY.returnToCoast):''}</aside><div id="toast" class="toast" hidden></div>`}`;
 if(state.stage===5&&state.space)ui.insertAdjacentHTML('beforeend','<div id="space-dock-slot"></div>');
 tribeMarkup='';
 updateHud();
}
function aimedSpecimen(){
 return !challenge.run && wayfinder.visible?.specimen || spaceSelected;
}
function updateHud(){
 if(mode==='game'&&inSpace(state)){
  refreshDestinations();updateHudContent();hudLayout.apply(ui);return;
 }
 updateHudContent();
 if(mode==='game'){
  hudLayout.apply(ui);
  refreshDestinations();
 }
}
function updateHudContent(){if(mode!=='game')return;if(inSpace(state)){const panel=document.getElementById('space-hud');if(panel&&!uiPointerHeld)syncMarkup(panel,spaceStatus(state,aimedSpecimen(),spaceBand));return;}if(navigation(state)?.mode==='global')return;if(inCommerce(state)){const panel=document.getElementById('commerce-status');if(panel&&!uiPointerHeld)syncMarkup(panel,commerceStatus(state));const notice=ui.querySelector('.field-notice');if(notice)notice.textContent=navigation(state)!.notice;return;}if(atSea(state)){const panel=document.getElementById('sailing-status');if(panel&&!uiPointerHeld)syncMarkup(panel,sailingStatus(state));const n=ui.querySelector('.field-notice');if(n)n.textContent=navigation(state)!.notice;return;}if(activeField(state)){const status=document.getElementById('field-status');if(status)status.innerHTML=fieldStatus(state);const conversion=document.getElementById('conversion-panel');if(conversion&&!uiPointerHeld)syncMarkup(conversion,conversionMarkup(state));const trade=document.getElementById('trade-panel');if(trade&&!uiPointerHeld)syncMarkup(trade,tradeMarkup(state));const military=document.getElementById('military-panel');if(military&&!uiPointerHeld)syncMarkup(military,militaryMarkup(state));const owner=ui.querySelector('.city-owner');const city=cityAt(state);if(owner&&city)owner.textContent=ownerName(state,city)+(city.owner.kind==='state'?' · návštěvník':'');const ownerId=ui.querySelector('.city-current-owner-id');if(ownerId&&city)ownerId.textContent=city.owner.id;const founding=document.getElementById('city-founding-status');if(founding)updateCityFounding(state,founding);const economy=document.getElementById('city-economy');if(economy&&!uiPointerHeld)updateCityEconomy(state,economy);const statesPanel=document.getElementById('states-overview');if(statesPanel&&!uiPointerHeld)syncMarkup(statesPanel,statesMarkup(state));const notice=ui.querySelector('.field-notice');if(notice)notice.textContent=navigation(state)!.notice;return;}
 const dock=document.getElementById('space-dock-slot');if(dock&&!uiPointerHeld)syncMarkup(dock,spaceDock(state,shipOffer?.state===state?shipOffer.creation:null));
 let incoming=ui.querySelector<HTMLElement>('#incoming-raid');if(!incoming){incoming=document.createElement('aside');incoming.id='incoming-raid';incoming.className='incoming-home panel';ui.append(incoming);}if(!uiPointerHeld)syncMarkup(incoming,incomingMarkup(state));(incoming as HTMLElement).hidden=!incoming.innerHTML;
 if(navigation(state)&&!ui.querySelector('.travel-shortcut')){const b=document.createElement('button');b.className='icon-btn travel-shortcut';b.dataset.action='atlas';b.textContent='N';b.title='Planeta a výpravy · N';b.setAttribute('aria-label','Planeta a výpravy · N');ui.querySelector('.toolbar')?.prepend(b);}
 const travelNotice=returnNotice?.state===state&&state.world.time-returnNotice.time<6?returnNotice.text:null;let returnToast=ui.querySelector('.travel-return-notice');if(travelNotice){if(!returnToast){returnToast=document.createElement('div');returnToast.className='travel-return-notice';returnToast.setAttribute('role','status');ui.append(returnToast);}returnToast.textContent=travelNotice;}else returnToast?.remove();
if(control()!=='body'){
 const tribe=currentTribe(),machines=currentMachines(),planet=currentPlanet(),container=document.getElementById('tribe-hud');
 if((tribe||machines||planet)&&container&&!uiPointerHeld){graphics.commandSelection=graphics.commandSelection.filter(u=>u.kind==='member'?!!tribe?.members.some(m=>m.id===u.id):!!machines?.fleet.some(m=>m.id===u.id));const markup=planet?planetHudMarkup(state,planetMap,graphics.planetFocus):machines?machineHudMarkup(state,selectedMachines()):tribeHudMarkup(state,selectedMembers(),buildChoice,animalsOpen,chiefOpen);if(markup!==tribeMarkup){const focused=document.activeElement as HTMLElement|null,focusedAction=focused?.dataset.action,panelFocused=focused?.classList.contains('tribe-selection');const chiefPhase=container.querySelector<HTMLElement>('.chief-panel')?.dataset.chiefPhase;syncMarkup(container,markup);const chiefPanel=container.querySelector<HTMLElement>('.chief-panel');if(chiefPanel&&chiefPanel.dataset.chiefPhase!==chiefPhase){chiefPanel.scrollTop=0;chiefPanel.querySelectorAll('details').forEach(d=>d.open=false);}tribeMarkup=markup;if(focused?.isConnected&&document.activeElement===focused){/* Keep the exact control when duplicate actions exist. */}else if(focusedAction&&container.querySelector(`[data-action="${focusedAction}"]`))container.querySelector<HTMLElement>(`[data-action="${focusedAction}"]`)!.focus({preventScroll:true});else if(panelFocused)container.querySelector<HTMLElement>('.tribe-selection')?.focus({preventScroll:true});}}
 const toast=document.getElementById('toast'),recent=state.messages.filter(m=>state.world.time-m.time<6).at(-1);if(toast){toast.hidden=!recent;if(recent)toast.textContent=recent.text;}return;
 }const p=state.player,s=statsFor(p.genome),currentStory=cellOverlay?null:journeyHint(state),cellGoal=cellGuide(state),guide=cellGoal??journeyGuide(state,currentStory);const set=(id:string,text:string)=>{const node=document.getElementById(id);if(node)node.textContent=text;};set('organism-name',p.genome.name);set('generation',COPY.generation(p.generation));set('dna',`${p.dna} ◇`);
 for(const [id,value] of [['health',p.health/s.maxHealth*100],['energy',p.energy],['oxygen',p.oxygen],['moisture',p.moisture]] as const){set(`${id}-value`,`${Math.max(0,Math.round(value))}`);const node=document.getElementById(`${id}-bar`);if(node)node.style.width=pct(value);}
 if (cellOverlay && cellGoal) {
  cellOverlay.update(state, cellGoal, graphics.yaw, currentFeedSelection(), foraging);
  return;
 }
 document.getElementById('oxygen-wrap')!.hidden=state.stage!==1;document.getElementById('moisture-wrap')!.hidden=state.stage!==2;
 set('depth-status',state.stage===1?(reefAssisted()&&wayfinder.visible&&(hudLayout.cellGuideEnabled||wayfinder.explicit)?'Auto · ':'')+ECOLOGY_COPY.depth(Math.max(0,12-p.pos.y))+(state.journey.legacy?'':ECOLOGY_COPY.water(reefWater(state,p.pos).oxygenUse,has(p.genome,'gills'))):'');
 if(activeCell(state))set('depth-status',`Růst ${cellTier(state)} / 3 · velikost ×${cellScale(state).toFixed(2).replace('.',',')}`);
 const breath=oxygenGuidance(state,oxygenReading?.world===state.world?oxygenReading.rate:0),oxygenHelp=document.getElementById('oxygen-help')!;oxygenHelp.hidden=!breath;if(breath){set('oxygen-value',`${Math.round(p.oxygen)} %`);oxygenHelp.innerHTML=`<strong>${breath.trend}</strong> · ${breath.reason}<br>${breath.help}`;document.getElementById('oxygen-wrap')!.classList.toggle('low-oxygen',breath.low);}
 const reefStatus=document.getElementById('reef-body-status')!,filterControl=reefFilterControl(state);reefStatus.hidden=!reefBodyEnabled(state);if(!reefStatus.hidden){reefStatus.textContent=reefOxygenTrend(state,oxygenReading?.world===state.world?oxygenReading.rate:0)+(filterControl?` · ${filterControl.active?'Filtr otevřený':'␣ držet · čistit vodu'}`:'');}
 set('bond-status',p.bonds.length?`∞ ${p.bonds.map(b=>state.journey.legacy?`${worldSpecies(state.world,b.species).name} ${Math.round(b.loyalty)}%`:ECOLOGY_COPY.partner(worldSpecies(state.world,b.species).name,b,worldSpecies(state.world,b.species).diet.map(d=>FOOD_LABEL[d]).join(' / '))).join(' · ')}`:has(p.genome,'symbiote')?COPY.seekPartner:COPY.anatomyHint);
 if(activeCell(state))set('bond-status',cellTier(state)===3?'Zelený kruh · jehloúst je kořist pro čelist.':'Červený kruh · jehloúst je zatím hrozba.');
 const nextObjective=document.getElementById('objective-next');if(nextObjective)syncMarkup(nextObjective,objectiveNextMarkup(state,guide,graphics.yaw));
 const patch=state.world.patches.find(q=>horizontalDistance(q.center,p.pos)<q.radius);
 const atNest=!state.journey.legacy&&nearNest(state);
 // The old nursery hint points the player away from land encounters.
 ui.querySelector<HTMLElement>('.biome-title')?.toggleAttribute('hidden',!!activeCreatureStage(state)&&!patch&&!atNest);
 if(atNest){
  set('biome-kicker','Domov druhu');set('biome-name',activeCreatureStage(state)?'Rodné hnízdo':COPY.nursery);
  set('biome-sub',state.stage===1?'Bezpečí · doplnění dechu':COPY.nurserySubtitle);
 }else{
 set('biome-name',patch?.name??(activeCell(state)?'Tichá hlubina':COPY.betweenWorlds));set('biome-sub',patch?patch.subtitle+(state.journey.legacy&&state.stage<2&&!fieldProgress(state)[patch.id]?.done?COPY.nicheHint:''):activeCell(state)?'✧ Schránka · △ Odtok':COPY.followNursery);set('biome-kicker',patch?COPY.patchStatus(patch.fertility,patch.discovered):COPY.openSpace);
 }
 if(!activeCreatureStage(state))document.getElementById('requirements')!.innerHTML=state.journey.legacy?(state.stage<2?transitionRequirements(state).map(r=>`<div class="requirement ${r.met?'met':''}"><span class="check">${r.met?'✓':'○'}</span><span>${r.label}</span><span class="req-value">${r.value}</span></div>`).join(''):`<p>${COPY.drought(state.campaign.drought)}</p>${[[COPY.restoreSprings,state.world.landmarks.filter(l=>l.kind==='spring'&&l.charge>=10).length+' / 3'],[COPY.stopInvaders,state.campaign.stageKills+' / 12'],[COPY.migratePartners,p.bonds.length+' / 2']].map(([l,v])=>`<div class="requirement"><span class="check">◇</span>${l}<span class="req-value">${v}</span></div>`).join('')}`):(cellHud(state)??journeyHud(currentStory,guide));
 if(activeCreatureStage(state)){
  set('journey-title','Cesta ke kmeni');
  let targetPanel=document.getElementById('species-target-slot');
  if(!targetPanel){targetPanel=document.createElement('div');targetPanel.id='species-target-slot';ui.append(targetPanel);}
  if(!uiPointerHeld)syncMarkup(targetPanel,creatureTargetMarkup(state,speciesCombat,currentFeedSelection(),speciesSelectionNotice));
  const requirements=document.getElementById('requirements')!,markup=creatureStageMarkup(state,speciesCombat,currentFeedSelection());
  const controls=document.getElementById('species-controls')!,controlMarkup=creatureStageControlsMarkup(state,speciesCombat,currentFeedSelection());
  if(!uiPointerHeld&&speciesControlsMarkup!==controlMarkup){syncCreatureStageMarkup(controls,controlMarkup);speciesControlsMarkup=controlMarkup;}
  if(!uiPointerHeld&&speciesMarkup!==markup){syncCreatureStageMarkup(requirements,markup);speciesMarkup=markup;}
 }else if(!state.journey.legacy&&currentStory)set('journey-title',guide?.title??currentStory.title);
 const recent=state.messages.filter(m=>state.world.time-m.time<6).at(-1);const toast=document.getElementById('toast')!;toast.hidden=!recent;if(recent)toast.textContent=recent.text;
 const selection=currentFeedSelection(),feeding=feedTarget(state,selection),passage=transitionStatus(state);
 const targets=[feeding,bondTarget(state),tendTarget(state)].filter((t):t is InteractionTarget=>!!t);
 const shell=activeCell(state)?targets.find(t=>t.action==='tend'&&t.kind==='culture'&&(t.ready||t.reason==='cooldown')&&state.cellGrowth!.sites.some(site=>site.part===t.id)):null;
 // A locked shell within ten metres is not an available T action.
 const choices=activeCell(state)&&!shell?targets.filter(t=>t.action!=='tend'||!state.cellGrowth!.sites.some(site=>site.part===t.id)):targets;
 const relevant=shell??(selection?feeding:primaryInteraction(choices));
 let hint=selection&&!feeding?`<b>${SELECTION_COPY.selected}</b>${SELECTION_COPY.missing}`:'';
 if(relevant){const name=relevant.label??(relevant.kind==='food'?FOOD_LABEL[state.world.resources.find(r=>r.id===relevant.id)!.kind]:relevant.kind==='spring'?state.world.landmarks.find(l=>l.id===relevant.id)!.name:worldSpecies(state.world,state.world.creatures.find(c=>c.id===relevant.id)!.species).name);const key={feed:'␣',bond:'R',tend:'T'}[relevant.action];hint=`<b>${escape(name)}</b><kbd>${key}</kbd> ${relevant.action==='feed'?(relevant.kind==='prey'?SELECTION_COPY.attack:SELECTION_COPY.eat)+' · ':''}${escape(relevant.detail?.replace(/^T · /,'')??INTERACTION_COPY[relevant.reason])}${relevant.reason==='cooldown'&&!relevant.detail?` · ${p.cooldown.toFixed(1)} s`:relevant.ready||relevant.detail||state.stage===1?'':` · ${relevant.distance.toFixed(1)} m`}`;}
 else if(!selection&&nearNest(state))hint=`<b>${COPY.nursery}</b><kbd>Tab</kbd> ${COPY.nextGeneration}`;
 else if(!selection&&passage.nearGate)hint=`<b>${passage.gate!.name}</b><kbd>G</kbd> ${escape(passage.kind==='legacy-ending'?COPY.guideToSafety:passage.detail)}`;
 if(relevant?.action==='feed'){const creature=relevant.kind==='prey'?state.world.creatures.find(c=>c.id===relevant.id):null,food=relevant.kind==='food'?state.world.resources.find(r=>r.id===relevant.id):null;hint+=`<small class="vertical-approach">${selection?SELECTION_COPY.selected+' · ':''}${creature?SELECTION_COPY.vitality(creature.health):food?SELECTION_COPY.portions(food.amount):''}</small>`;}
 if(relevant?.kind==='prey'&&rootCarrier(state,Number(relevant.id)))hint+=`<small class="vertical-approach">${ROOT_DISPERSAL_COPY.carrier}</small>`;
 if(relevant?.kind==='food'){const cutting=rootlet(state,Number(relevant.id));if(cutting)hint+=`<small class="vertical-approach">${ROOT_DISPERSAL_COPY.rootlet(cutting.vitality)} · ${ROOT_DISPERSAL_COPY.rootletHelp}</small>`;}
 if(relevant&&state.stage===1&&!relevant.ready)hint+=`<small class="vertical-approach">${ECOLOGY_COPY.approach(horizontalDistance(p.pos,relevant.pos),relevant.pos.y-p.pos.y)}</small>`;
 if(recent&&(hideObsoleteFeedToast(recent.text,state.world,feeding,relevant)||relevant&&(recent.text===relevant.detail||recent.text===INTERACTION_COPY[relevant.reason])||selection&&!feeding&&recent.text===SELECTION_COPY.missing||!selection&&!relevant&&passage.nearGate&&recent.text===passage.detail))toast.hidden=true;
 if(filterControl){hint+=`<small class="secondary-care"><kbd>␣</kbd> ${filterControl.active?'Čistíš okolní vodu · pohyb zpomalen':filterControl.ready?'Držet · čistit vodu i bez potravy':'Filtr potřebuje energii'}</small>`;}
 if(selection&&!shell&&!state.journey.legacy){const care=choices.find(t=>t.action==='tend');if(care)hint+=`<small class="secondary-care"><kbd>T</kbd> ${escape(care.label??JOURNEY_UI_COPY.life)} · ${escape(care.detail?.replace(/^T · /,'')??INTERACTION_COPY[care.reason])}</small>`;}
 if(activeCell(state)){
  // Transient advice must never eclipse either the player or the current goal.
  if(recent&&(recent.text.startsWith('Jez malé řasy ·')||recent.text.startsWith('Růst ')&&state.world.time-recent.time>1.8))toast.hidden=true;
  if(!toast.hidden&&recent?.text.startsWith('Růst '))toast.textContent=`Růst ${cellTier(state)} / 3 · +10 DNA`;
  if(foraging.swimming&&!shell)hint='<b>Plavu k soustu</b> WASD · převzít řízení';
  if(foraging.waitingForShell)hint='<b>Otevírám schránku…</b>';
  if(passage.ready)hint='<b>Odtok</b><kbd>G</kbd> Vplout do útesu';
 }
 if(activeCreatureStage(state)&&recent?.text.startsWith('Život druhu ·')&&ui.querySelector('.objective[open]'))toast.hidden=true;
 document.getElementById('interaction')!.innerHTML=activeCreatureStage(state)&&encounterTarget(state,selection)?'':hint;
 const mother=cellGoal?null:motherContext(state),label=document.getElementById('journey-source-label')!,screen=mother?graphics.worldLabelPosition(mother.pos):null;
 label.hidden=!mother||!screen;
 if(mother&&screen){label.style.left=`${screen.x}%`;label.style.top=`${screen.y}%`;label.classList.toggle('ready',mother.ready);label.innerHTML=`${mother.label}<small>${mother.ready?'<kbd>T</kbd> ':''}${escape(mother.detail)}</small>`;}
 for(const a of ['feed','bond','tend'] as const){const node=ui.querySelector<HTMLButtonElement>(`[data-action="${a}"]`),target=targets.find(t=>t.action===a);if(node){const buffered=a==='tend'&&!!shell;
 node.classList.toggle('unavailable',!buffered&&!target?.ready);
 if(a==='tend'&&activeCell(state))node.innerHTML=`<kbd>T</kbd>${buffered?'Objevit':JOURNEY_UI_COPY.life}`;node.title=target?(target.detail??INTERACTION_COPY[target.reason]):INTERACTION_COPY.distance;}}
 if(activeCreatureStage(state)){const recruitment=creatureRecruitment(state,currentFeedSelection()),node=ui.querySelector<HTMLButtonElement>('[data-action="bond"]');if(node){const resident=recruitment.kind==='resident',member=recruitment.kind==='member';node.innerHTML=`<kbd>R</kbd>${resident?'Do smečky':member?'Ve smečce':COPY.bond}`;node.disabled=resident||member?!recruitment.ready:false;if(resident||member){node.classList.toggle('unavailable',!recruitment.ready);node.title=recruitment.reason;}}}
 const feedButton=ui.querySelector<HTMLButtonElement>('[data-action="feed"]');if(feedButton){if(activeCreatureStage(state))feedButton.disabled=selection?.kind==='creature'?!speciesCombat||!speciesActionAvailability(state,'bite',selection).ready:!feeding?.ready;feedButton.innerHTML=`<kbd>␣</kbd>${feeding?.kind==='prey'||selection?.kind==='creature'?SELECTION_COPY.attack:SELECTION_COPY.eat}`;if(selection&&!feeding)feedButton.title=SELECTION_COPY.missing;if(activeCreatureStage(state)&&selection?.kind==='creature'&&!speciesCombat){feedButton.innerHTML='<kbd>B</kbd>Přepnout na boj';feedButton.title='Útok vyžaduje bojový režim B a vybraný cíl.';}if(activeCreatureStage(state)&&selection?.kind==='creature'&&speciesCombat)feedButton.title=speciesActionAvailability(state,'bite',selection).reason;if(filterControl){feedButton.innerHTML=`<kbd>␣</kbd>${filterControl.label}`;feedButton.classList.toggle('unavailable',!filterControl.ready&&!feeding?.ready);feedButton.title=filterControl.detail;}}
 const offerButton=ui.querySelector<HTMLButtonElement>('[data-action="offer"]');if(offerButton){offerButton.classList.toggle('unavailable',!state.journey.cargo||p.cooldown>0);offerButton.title=JOURNEY_UI_COPY.offerTooltip;}
 const pulseButton=ui.querySelector<HTMLButtonElement>('[data-action="pulse"]');if(pulseButton){const recharge=state.journey.legacy?p.cooldown:p.abilityRecharge,inherited=activeCellAdaptation(state),organ=has(p.genome,'toxin')||has(p.genome,'sonar')||!!inherited,cost=has(p.genome,'toxin')&&p.energy>=15?15:has(p.genome,'sonar')||inherited==='antenna'?3:inherited==='spines'?6:15;const label=recharge>0?COPY.pulseRecharging(recharge):inherited&&!has(p.genome,'toxin')&&!has(p.genome,'sonar')?CELL_ADAPTATIONS[inherited].name:COPY.pulse;pulseButton.innerHTML=`<kbd>X</kbd>${label}`;pulseButton.classList.toggle('unavailable',!organ||recharge>0||p.energy<cost);pulseButton.title=!organ?COPY.pulseNeedsOrgan:recharge>0?label:p.energy<cost?COPY.pulseNeedsEnergy(cost):COPY.pulseReady(cost);}
 if(activeCreatureStage(state)&&pulseButton&&has(p.genome,'toxin')){pulseButton.disabled=!speciesCombat||p.abilityRecharge>0||p.energy<15;pulseButton.innerHTML='<kbd>X</kbd>'+(!speciesCombat?'Toxin · jen v boji':'Toxin · zasáhne i přátele');pulseButton.title=!speciesCombat?'Plošný útok vyžaduje bojový režim B.':'Plošný toxin zasáhne i přátelské tvory v okolí.';}
 if(creatureLand()&&p.genome.version===2){
  const caps=creatureCapabilities(p.genome),actions=p.creatureActions??emptyCreatureActions(),support=creatureSupport(p.genome,p,{groundAt:(x,z)=>groundHeight(x,z,state.world.stage),obstacles:state.world.obstacles,bound:WORLD_BOUND});
  const available=creatureActionAvailability(caps,actions,p.energy,support.grounded);
  for(const action of ['jump','communicate'] as const){if(action==='communicate'&&activeCreatureStage(state))continue;const node=ui.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);if(!node)continue;const reason=available[action],timer=action==='jump'?actions.jumpRecharge:actions.communicationRecharge;
   node.classList.toggle('unavailable',!!reason);node.title=reason==='structure'?caps.reasons[action]??'':reason==='support'?COPY.jumpSupport:reason==='energy'?COPY.jumpEnergy:reason==='recharge'?COPY.actionRecharge(timer):action==='jump'?COPY.jumpReady:COPY.communicationReady;
   node.innerHTML=`<kbd>${action==='jump'?'Q':'V'}</kbd>${action==='jump'?COPY.jump:caps.communicate.mode==='gesture'?COPY.gesture:COPY.voice}`;
  }
 }
 const gateButton=ui.querySelector<HTMLButtonElement>('[data-action="gate"]');if(gateButton){gateButton.classList.toggle('unavailable',!passage.ready);gateButton.title=passage.detail;gateButton.innerHTML=`<kbd>G</kbd>${state.stage===2&&!state.journey.legacy?PROGRESSION_COPY.ending:COPY.passage}`;}
 const map=(x:number)=>90+x*.86;const sense=senseRange(state),liveRequirements=journeyRequirements(state),siteReadiness=new Map(activeSites(state).map((site,index)=>[site.id,liveRequirements[index]]));
 document.getElementById('radar')!.innerHTML=`<circle cx="90" cy="90" r="78" fill="none" stroke="#c8dfca25"/><path d="M90 12V168M12 90H168" stroke="#c8dfca18"/><text x="90" y="11" text-anchor="middle" fill="#e2d4ad" font-size="9">N</text>${state.world.patches.map(q=>`<circle cx="${map(q.center.x)}" cy="${map(q.center.z)}" r="21" fill="${q.discovered?'#a6cbaa15':'#a6cbaa04'}" stroke="#a6cbaa30"/><text x="${map(q.center.x)}" y="${map(q.center.z)+3}" text-anchor="middle" fill="#bdd9c999" font-size="9">${q.id+1}</text>`).join('')}${state.world.resources.filter(r=>r.amount>=1&&s.diet.includes(r.kind)&&distance(r.pos,p.pos)<sense).map(r=>`<circle cx="${map(r.pos.x)}" cy="${map(r.pos.z)}" r="1.4" fill="#c4eacc"/>`).join('')}${state.world.creatures.filter(c=>distance(c.pos,p.pos)<sense).map(c=>{const spec=worldSpecies(state.world,c.species);return `<text x="${map(c.pos.x)}" y="${map(c.pos.z)}" fill="${spec.role==='partner'?'#eecb98':spec.role==='predator'?'#e29b8e':'#badac3'}" font-size="7">${spec.role==='partner'?'∞':spec.role==='predator'?'×':'·'}</text>`;}).join('')}${!state.journey.legacy?activeSites(state).filter(site=>site.observed||distance(site.source,p.pos)<sense).map(site=>`<text x="${map(site.source.x)}" y="${map(site.source.z)+3}" fill="${siteReadiness.get(site.id)?.met?'#a0eebf':site.resolved?'#bd9b66':'#f1c68a'}" font-size="12" text-anchor="middle">${site.resolved?'✦':'❋'}</text>${site.observed?site.refuges.map(v=>`<circle cx="${map(v.x)}" cy="${map(v.z)}" r="3.5" fill="none" stroke="#edce9b"/>`).join(''):''}`).join(''):''}${guide?.target?`<circle cx="${map(guide.target.x)}" cy="${map(guide.target.z)}" r="7" fill="none" stroke="#ffe5a7" stroke-width="2"/>`:""}${activeCreatureStage(state)?state.creatureStage!.nests.map(n=>`<circle cx="${map(n.pos.x)}" cy="${map(n.pos.z)}" r="4.5" fill="none" stroke="${n.relationship>=60?'#acecc3':n.relationship<=-40?'#ee947d':'#ffdf91'}" stroke-width="2"/>`).join(''):''}${discoveryState(state)?.remains.map(r=>`<text x="${map(r.pos.x)}" y="${map(r.pos.z)+3}" text-anchor="middle" fill="${r.collected?'#a4c5b3':'#ffe3aa'}" font-size="12">✧</text>`).join('')??''}${discoveryState(state)?.migration?`<circle cx="${map(discoveryState(state)!.migration!.pos.x)}" cy="${map(discoveryState(state)!.migration!.pos.z)}" r="4" fill="#a8eddf"/>`:''}${state.world.landmarks.map(l=>`<text x="${map(l.pos.x)}" y="${map(l.pos.z)+3}" text-anchor="middle" fill="#edce9b" font-size="12">${l.kind==='nest'?'◇':l.kind==='gate'?'△':'⊙'}</text>`).join('')}<circle cx="${map(p.pos.x)}" cy="${map(p.pos.z)}" r="3.3" fill="#ebf7df"/><path d="M0 -7L-3 -1L3 -1Z" transform="translate(${map(p.pos.x)} ${map(p.pos.z)}) rotate(${180-p.heading*180/Math.PI})" fill="#ebf7df"/>`;
 if(activeCell(state))document.getElementById('radar')!.innerHTML+=state.cellGrowth!.sites.filter(site=>!site.collected).map(site=>`<text x="${map(site.pos.x)}" y="${map(site.pos.z)}" fill="#f7df9d" text-anchor="middle" font-size="13">✧</text>`).join('');
}
function requirementRows(requirements:ReturnType<typeof transitionRequirements>){return requirements.map(r=>`<div class="requirement ${r.met?'met':''}"><span class="check">${r.met?'✓':'○'}</span><span>${escape(r.label)}</span><span class="req-value">${escape(r.value)}</span></div>`).join('');}
function journeyHud(hint:ReturnType<typeof journeyHint>,guide:ReturnType<typeof journeyGuide>){if(!hint)return '';const requirements=journeyRequirements(state),passage=transitionStatus(state);return `${guide?`<div class="quest-next"><span class="eyebrow">Co teď · ${guide.step}</span><p>${escape(guide.instruction)}</p>${guide.target?`<div class="quest-location">◎ Cíl na mapě · ${escape(guide.location)}</div>`:''}</div><p class="quest-completion"><strong>Hotovo, až:</strong> ${escape(guide.done)}</p>`:`<p class="journey-problem">${escape(hint.text)}</p>`}${state.stage<2&&requirements.every(r=>r.met)?`<p class="notice">${escape(passage.detail)}</p>`:''}<div class="journey-checklist">${activeSites(state).map((site,index)=>{const current=requirements[index];return `<div class="${current.met?'alive':''}"><span>${current.met?'✓':site.id===hint.site.id?'›':'○'}</span><span>${escape(SITE_STORIES[site.id].title)}</span></div>`;}).join('')}</div><p class="tiny quest-journal-hint">Další možnosti a příběh najdeš v deníku.</p>`;}

function journeyJournal(){const passage=transitionStatus(state),requirements=journeyRequirements(state);showModal(JOURNEY_UI_COPY.journalTitle,`${speciesInheritanceMarkup(state)}${lineageHistoryMarkup(state)}<p>${activeCell(state)?'Dvě sousta otevřou první schránku. Objev část, přestav tělo a po sedmi soustech pokračuj severním odtokem.':JOURNEY_COPY.stage[worldStageFor(state.stage)]}</p><p class="notice">${activeCell(state)?'K postupu stačí růst a jedna generace s použitým objevem. Porosty níže jsou dobrovolné. Staré dokončené ekologické cesty zůstávají platné.':JOURNEY_UI_COPY.progressExplanation}</p><h3>${state.stage<2?PROGRESSION_COPY.passage:PROGRESSION_COPY.ending}</h3>${requirementRows(passage.requirements)}${passage.routes.length?`<p>${PROGRESSION_COPY.alternatives}</p>${requirementRows(passage.routes)}`:''}<p class="notice">${escape(passage.detail)}</p>${activeSites(state).map((site,index)=>{const story=SITE_STORIES[site.id],current=requirements[index],canopy=canopyGuidance(state,site)??terraceGuidance(state,site),planted=canopy?null:plantedStatus(state,site);return `<article class="journey-entry"><div class="eyebrow">${site.resolved?PROGRESSION_COPY.history:site.observed?JOURNEY_UI_COPY.observed:JOURNEY_UI_COPY.unknown}</div><h3>${site.observed?story.title:state.world.patches[site.patch].name}</h3><p>${site.observed?(canopy?escape(canopy.text):site.resolved?siteOutcome(site):story.problem):JOURNEY_UI_COPY.observeInstruction}</p><p class="notice">${PROGRESSION_COPY.current}: ${escape(current.value)}</p>${planted?`<p class="notice">${escape(planted.text)}</p>`:''}${site.observed?(canopy?.choices??story.choices).map(c=>`<p class="journey-choice">↗ ${c}</p>`).join(''):''}${site.resolved?`<small>${JOURNEY_UI_COPY.lineageMethod} ${site.method==='hunt'?JOURNEY_UI_COPY.huntMethod:site.method==='guide'?JOURNEY_UI_COPY.guideMethod:JOURNEY_UI_COPY.cultivateMethod}</small>`:''}</article>`;}).join('')}${discoveryJournal(state)}<h3>${JOURNEY_UI_COPY.inhabitants}</h3><div class="species-list">${SPECIES.filter(s=>s.stage===state.stage).map(s=>`<div class="species-card"><strong>${s.name} · ${state.world.creatures.filter(c=>c.species===s.id).length}</strong><p>${s.description}</p>${state.journey.rootDispersal&&s.id==='gnaw'?`<p>${ROOT_DISPERSAL_COPY.choice}</p><p>${ROOT_DISPERSAL_COPY.fragile}</p>`:''}</div>`).join('')}</div><p class="tiny">${JOURNEY_UI_COPY.hunterInstruction}</p>${button('close',COPY.backToWorld,true)}`,true);}
function showModal(title:string,body:string,large=false){const notice=modalError?`<p class="error" role="status">${escape(modalError)}</p>`:'';ui.innerHTML=`<div class="modal-backdrop"><section class="modal panel ${large?'large':''}" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1"><div class="row spread"><span class="eyebrow">${COPY.modalBrand}</span><button class="icon-btn" data-action="close" title="${COPY.close}" aria-label="${COPY.close}">×</button></div><h2 id="modal-title">${title}</h2>${mode==='saves'?notice+body:body+notice}</section></div>`;focusDialog(ui);}
function pause(){showModal(COPY.pauseTitle,`${button('close',COPY.resume,true,'class="wide"')}<div style="margin-top:20px">${settingsMarkup()}</div><div class="row pause-actions" style="margin-top:25px">${storageBlocked?button('export',COPY.export,true):button('save',COPY.save)}${button('saves',COPY.myLineages)}${button('library','Knihovna tvorů')}${button('building-open','Knihovna budov')}${button('vehicle-open','Knihovna vozidel')}${button('ship-open','Knihovna lodí')}${button('help',COPY.controls)}</div>${returnMode==='game'?`<div style="margin-top:15px">${button('menu',COPY.mainMenu)}</div>`:''}${returnMode==='game'&&control()==='body'&&state.campaign.won?`<p class="tiny">${ERA_COPY.continueToTribeHelp}</p>${button('continue-era',ERA_COPY.continueToTribe)}`:''}`);}
function help(){
 const playing=returnMode==='game';
 const context:PlayContext=!playing?'opening':inSpace(state)?'space':navigation(state)?.mode==='global'?'atlas':inCommerce(state)||atSea(state)?'travel':activeField(state)?'field':currentPlanet()?'planet':currentMachines()?'machines':currentTribe()?'tribe':activeCreatureStage(state)?'creature':state.stage===1?'reef':'opening';
 const detail=context==='space'?SPACE_HELP:context==='planet'?PLANET_COPY.help:context==='machines'?MACHINE_COPY.help:context==='tribe'?TRIBE_COPY.help:context==='opening'||context==='reef'?COPY.editorHelp:'';
 const guide=playerHelp(context,detail,(!playing || !!activeCell(state)) && hudLayout.cellGuideEnabled);
 showModal(guide.title,guide.markup+button('close',playing?COPY.backToWorld:COPY.understood,true),true);
}
function saves(){showModal(COPY.savesTitle,saveMenuMarkup(loadGames(),returnMode==='game'));}
function journal(){if(inSpace(state)){showModal('Výprava ke hvězdám',`${speciesInheritanceMarkup(state)}${spaceJournal(state)}${lineageHistoryMarkup(state)}${button('close','Zpět k lodi',true)}`,true);return;}if(control()!=='body'){showModal(CHAPTERS[state.stage].title,`${speciesInheritanceMarkup(state)}${lineageHistoryMarkup(state)}<p>${currentPlanet()?PLANET_COPY.objective:currentMachines()?MACHINE_COPY.objective:currentTribe()?TRIBE_COPY.objective:ERA_COPY.previewHelp}</p><div class="lineage">${state.lineage.map(l=>`<div class="lineage-item"><strong>${COPY.lineageStep(l.generation,CHAPTERS[l.stage].short)}</strong>${escape(l.event)}</div>`).join('')}</div>${button('close',COPY.backToWorld,true)}`,true);return;}if(!state.journey.legacy){journeyJournal();return;}showModal(COPY.journalTitle,`${speciesInheritanceMarkup(state)}${lineageHistoryMarkup(state)}<p>${CHAPTERS[state.stage].instruction}</p>${state.stage<2?`<p class="notice">${COPY.fieldInstruction}</p>`:''}${state.stage<2?transitionRequirements(state).map(r=>`<div class="requirement ${r.met?'met':''}"><span class="check">${r.met?'✓':'○'}</span>${r.label}<span class="req-value">${r.value}</span></div>`).join(''):`<div class="species-list"><div class="species-card"><strong>${COPY.restorationTitle}</strong><p>${COPY.restorationInstruction}</p></div><div class="species-card"><strong>${COPY.predatorTitle}</strong><p>${COPY.predatorInstruction}</p></div><div class="species-card"><strong>${COPY.migrationTitle}</strong><p>${COPY.migrationInstruction}</p></div></div>`}<h3 style="margin-top:26px">${COPY.livingLandscape}</h3>${state.world.patches.map(p=>`<div class="journal-patch"><h3>${p.discovered?p.name:COPY.unknownPatch(p.id+1)}</h3><p>${state.stage<2?(fieldProgress(state)[p.id]?.done?COPY.fieldDone:COPY.fieldPending)+' · ':''}${COPY.patchHistory(p.fertility,p.harvested,p.hunted,p.restored)}</p><div class="meter"><i style="width:${Math.min(100,p.fertility*80)}%"></i></div></div>`).join('')}<h3 style="margin-top:26px">${COPY.inhabitants}</h3><div class="species-list">${SPECIES.filter(s=>s.stage===state.stage).map(s=>`<div class="species-card"><strong>${s.name} · ${state.world.creatures.filter(c=>c.species===s.id).length}</strong><p>${s.description}</p></div>`).join('')}</div><p class="tiny" style="margin-top:20px">${COPY.ecologyExplanation}</p>${button('close',COPY.backToWorld,true)}`,true);}
function creatureGenome(){return creatureEdit.draft.version===2?creatureEdit.draft:upgradeCreatureGenome(creatureEdit.draft);}
function creatureNumber(key:string,label:string,value:number,min:number,max:number,step=.05,readonly=false){return `<label class="creature-number"><span>${label}</span><input type="number" ${readonly?'readonly title="Krajní obratel má pevnou podélnou polohu"':''} data-creature="${key}" aria-label="${label}" step="${step}" min="${min}" max="${max}" value="${Number(value.toFixed(4))}"></label>`;}
function creatureChoice(key:string,label:string,value:string,options:[string,string][]){return `<label>${label}<select data-creature="${key}" aria-label="${label}">${options.map(([v,t])=>`<option value="${v}" ${v===value?'selected':''}>${t}</option>`).join('')}</select></label>`;}
function creatureTrialMarkup(){
 if(creatureEdit.draft.version===1)return `<div class="preview-controls">${(['idle','move','feed'] as const).map(v=>`<button data-action="preview:${v}" aria-pressed="${graphics.previewMode===v}">${EDITOR_PREVIEW_COPY[v]}</button>`).join('')}</div><p>${CC.legacyAbilities}</p>`;
 return `<div class="preview-controls" aria-label="${CC.try}">${(['idle','walk','jump','attack','communicate'] as const).map(action=>`<button data-action="trial:${action}" aria-describedby="creature-trial-status">${action==='idle'?CC.idle:action==='walk'?CC.walk:action==='jump'?CC.jump:action==='attack'?CC.bite:CC.voice}</button>`).join('')}${button('trial:reset',CC.restart)}</div><p id="creature-trial-status" class="tiny" role="status"></p>`;
}
function refreshCreatureTrialControls(){
 const p=creatureTrial.preview,a=graphics.editorAnatomy,c=graphics.editorCapabilities;
 if(!p||!a||!c||mode!=='editor'||creatureView!=='try')return;
 const support=creatureSupport(p.genome,p.runtime,PREVIEW_ENVIRONMENT,a),availability=creatureActionAvailability(c,p.runtime.actions,p.runtime.energy,support.grounded);
 const temporary=(reason:string|null)=>reason==='support'?CC.support:reason==='energy'?CC.energy:reason==='recharge'?CC.recharge:undefined;
 const bite=queryCreatureBite(p.genome,p.runtime.pos,p.runtime.heading,creaturePreviewTarget(p.genome,a),()=>false);
 const reasons:Record<string,string|undefined>={walk:c.reasons.walk,jump:c.reasons.jump??temporary(availability.jump),attack:c.reasons.bite??(p.runtime.energy<c.bite.energy?CC.energy:p.interactionRecharge>0?CC.recharge:!bite.ready?CC.outOfReach:undefined),communicate:c.reasons.communicate??temporary(availability.communicate)};
 const labels:Record<string,string>={walk:CC.walk,jump:CC.jump,attack:CC.bite,communicate:c.communicate.mode==='gesture'?CC.gesture:CC.voice};
 for(const action of ['idle','walk','jump','attack','communicate']){
  const button=ui.querySelector<HTMLButtonElement>(`[data-action="trial:${action}"]`);if(!button)continue;
  button.disabled=!!reasons[action];if(labels[action])button.textContent=labels[action];
  if(action==='idle'||action==='walk')button.setAttribute('aria-pressed',String(action==='walk'?creatureTrial.walking:!creatureTrial.walking));
 }
 const status=ui.querySelector('#creature-trial-status');
 if(status)status.textContent=`${CC.practiceEnergy} ${p.runtime.energy.toFixed(1)} · ${p.feeding>0?CC.hit+' '+c.bite.damage.toFixed(1):bite.ready?CC.targetReady:CC.targetWaiting}. `+Object.entries(reasons).filter(([,reason])=>reason).map(([action,reason])=>`${labels[action]}: ${reason}`).join(' ');
}
function creatureCatalogInvestment(kind:AdaptationId){return creaturePartInvestment({id:'catalog-preview',kind,axial:0,angle:0,scale:1,mirrored:['legs','arms','fins'].includes(kind),...(['legs','arms'].includes(kind)?{limb:defaultCreatureLimb(kind as 'legs'|'arms')}: {})});}
function creatureAbilitiesMarkup(){
 const preview=creaturePreview();
 return `<h3>${CC.abilities}</h3>${creatureAbilityRows(preview,libraryEditing?.baseline??state.player.genome,libraryEditing?false:state.journey.legacy).map(row=>`<div class="creature-ability" data-ability="${row.key}" data-change="${row.reason?'locked':row.value>row.previous?'gain':row.value<row.previous?'loss':'same'}"><div class="row"><span>${row.label}</span><b>${row.value.toFixed(1)}${row.unit} <em>${editorStatDelta(row.value,row.previous)}</em></b></div><p class="tiny">${escape(row.reason??row.detail)}</p></div>`).join('')}${preview.genome.version===1?`<p class="tiny">${CC.legacyAbilities}</p>`:''}`;
}
function creatureEditor(){
 const leftScroll=ui.querySelector<HTMLElement>('.editor-left')?.scrollTop??0,rightScroll=ui.querySelector<HTMLElement>('.editor-right')?.scrollTop??0;
 const g=creatureGenome(),selection=creatureEdit.selection,part=g.parts.find(p=>p.id===selected),node=selection?.kind==='spine'?g.body.spine.find(n=>n.id===selection.nodeId):null,joint=selection?.kind==='joint'?part?.limb?.joints.find(j=>j.id===selection.jointId):null,quote=editorQuote(draft);
 graphics.hideHandles=creaturePanel==='skin';
 graphics.creatureConstruction=creatureView==='build';graphics.creatureSelection=selection;graphics.previewMode=creatureView==='build'?'idle':graphics.previewMode;refreshEditorSelection();
 let left='',right='';
 if(creaturePanel==='body'){
  left=`<h3>${CC.spine}</h3><p class="tiny">${CC.spineHelp}</p><div class="creature-node-list">${g.body.spine.map((n,i)=>`<button data-action="creature-spine:${n.id}" aria-pressed="${node?.id===n.id}">Obratel ${i+1}${i===0?' · ocas':i===g.body.spine.length-1?' · hlava':''}</button>`).join('')}</div>`;
  right=`${libraryEditing?libraryDescription():''}<label>${libraryEditing?'Jméno tvora':COPY.lineageName}<input data-genome="name" maxlength="32" value="${escape(g.name)}"></label>${creatureNumber('length',COPY.bodyLength,g.length,.65,2.4)}${creatureNumber('width',COPY.bodyWidth,g.width,.55,1.8)}<div class="body-shape"><h3>${node?'Obratel '+(g.body.spine.indexOf(node)+1):'Vyber obratel'}</h3>${node?creatureNumber('node.axial','Poloha obratle',node.axial,-.9,.9,.05,node===g.body.spine[0]||node===g.body.spine.at(-1))+creatureNumber('node.width','Šířka obratle',node.width,.35,2)+creatureNumber('node.height','Výška obratle',node.height,.35,2)+creatureNumber('node.bend','Zvednutí obratle',node.bend,-2.5,2.5)+`<div class="creature-buttons">${button('creature-insert-spine','Vložit za obratel',false,g.body.spine.length>=15||g.body.spine.indexOf(node)===g.body.spine.length-1?'disabled':'')}${button('creature-remove-spine','Odebrat obratel',false,g.body.spine.length<=3||g.body.spine.indexOf(node)===0||g.body.spine.indexOf(node)===g.body.spine.length-1?'disabled':'')}</div>`:''}</div>`;
 }else if(creaturePanel==='parts'){
  left=`<h3>${CC.parts}</h3><p class="tiny">${g.parts.length} / 18 částí · zrcadlený pár je jeden záznam</p>${editorCatalog().map(a=>`<button class="part-card" data-action="add:${a.id}" ${!a.eligible||a.stage>editorLimitStage()?'disabled':''}><span class="glyph">${glyphs[a.id]}</span><span><strong>${a.name}</strong><small>${escape(discoveryDescription(state,a.id as AdaptationId)??(a.id==='legs'||a.id==='arms'?'Řetězec s koncovým slotem':a.description))}</small></span><em title="Cena výchozí části včetně kloubů a symetrie">${creatureCatalogInvestment(a.id as AdaptationId).toFixed(1)}</em></button>`).join('')}`;
  right=`<div class="part-list">${g.parts.map(p=>`<button class="part-chip ${p.id===selected?'active':''}" data-action="select:${p.id}">${editorAdaptation(p.kind).name}</button>`).join('')}</div>`;
  if(part){right+=`<h3>${editorAdaptation(part.kind).name}</h3>${creatureNumber('part.axial','Poloha části',part.axial,-1,1)}${creatureNumber('part.angle','Úhel části',part.angle,-Math.PI,Math.PI)}${creatureNumber('part.scale','Velikost části',part.scale,.55,1.65)}<label class="row"><input type="checkbox" data-creature="part.mirrored" ${part.mirrored?'checked':''}>Zrcadlit</label><p class="tiny">${part.mirrored?CC.pair:CC.single}<br><b data-creature-price>${creaturePartInvestment(part).toFixed(1)} DNA</b></p>`;
   if(part.limb){right+=`<div class="creature-buttons">${part.limb.joints.map((j,i)=>`<button class="secondary" data-action="creature-joint:${j.id}" aria-pressed="${joint?.id===j.id}">Kloub ${i+1}</button>`).join('')}${button('creature-end','Koncový slot')}</div>`;
    if(joint)right+=`<h3>Kloub ${part.limb.joints.indexOf(joint)+1}</h3>${(['x','y','z'] as const).map((axis,i)=>creatureNumber('joint.'+axis,['X · do strany','Y · nahoru','Z · k hlavě'][i],joint.offset[axis],-4.5,4.5)).join('')}${creatureNumber('joint.radius','Poloměr kloubu',joint.radius,.06,.3,.05)}<div class="creature-buttons">${button('creature-insert-joint','Rozdělit kost',false,part.limb.joints.length>=4?'disabled':'')}${button('creature-remove-joint','Odebrat kloub',false,part.limb.joints.length<=2||part.limb.joints.at(-1)===joint?'disabled':'')}</div>`;
    const end=part.limb.end;right+=`<div class="creature-slot"><h3>${part.kind==='legs'?CC.slotFoot:CC.slotHand}</h3>${creatureChoice('end.kind','Osazení',end.kind,part.kind==='legs'?[['none','Prázdné'],['foot','Chodidlo']]:[['none','Prázdné'],['hand','Ruka']])}${end.kind!=='none'?creatureChoice('end.style','Tvar zakončení',end.style,end.kind==='foot'?[['pad','Polštářek'],['claw','Drápy']]:[['palm','Dlaň'],['pincer','Kleště']])+creatureNumber('end.scale','Velikost zakončení',end.scale,.55,1.65):''}<p class="tiny">${CC.slotHelp}</p></div>`;
   }right+=button('remove',COPY.removePart);
  }else right+='<p>Vyber část těla nebo ji přidej z katalogu.</p>';
 }else{
  left=`<h3>${CC.skin}</h3><p class="tiny">Barva, vzor a povrch stojí 0 DNA. Plátovaný povrch nenahrazuje krunýř.</p>${mantleLooksMarkup()}`;
  right=creatureNumber('hue',COPY.hue,g.hue,0,360,1)+creatureChoice('pattern',COPY.pattern,String(g.pattern),[COPY.pearls,COPY.stripes,COPY.spots,COPY.veins].map((v,i)=>[String(i),v]))+creatureChoice('skin.finish','Povrch',g.body.skin.finish,[['smooth','Hladký'],['pebbled','Zrnitý'],['plated','Plátovaný']])+creatureNumber('skin.secondaryHue','Druhý odstín',g.body.skin.secondaryHue,0,360,1)+creatureNumber('skin.contrast','Kontrast',g.body.skin.contrast,0,1)+creatureNumber('skin.patternScale','Měřítko vzoru',g.body.skin.patternScale,.5,2);
 }
 ui.innerHTML=`<header class="editor-heading"><div class="eyebrow">${libraryEditing?'KNIHOVNA TVORŮ':COPY.editorGeneration(state.player.generation+1)}</div><h2>${COPY.editorTitle}</h2></header><div class="editor-tools">${button('undo','↶ Zpět',false,historyUndo().length?'':'disabled')}${button('redo','↷ Znovu',false,historyRedo().length?'':'disabled')}<button class="icon-btn" data-action="cancel-editor" title="${COPY.cancelEdits}">×</button></div><div class="editor-center-caption creature-caption"><div class="preview-controls">${button('creature-view:build',CC.build,creatureView==='build',`aria-pressed="${creatureView==='build'}"`)}${button('creature-view:try',CC.try,creatureView==='try',`aria-pressed="${creatureView==='try'}"`)}</div><p>${creatureView==='try'?CC.previewHelp:creaturePanel==='skin'?'Tažením otáčej, kolečkem přibližuj. Vzhled můžeš kdykoli vrátit.':CC.handleHelp}</p>${creatureView==='try'?`${creatureTrialMarkup()}`:''}</div><aside class="editor-left panel creature-panel"><nav class="creature-tabs" aria-label="Konstrukce">${(['body','parts','skin'] as const).map(k=>`<button data-action="creature-panel:${k}" aria-pressed="${creaturePanel===k}">${CC[k]}</button>`).join('')}</nav>${left}</aside><aside class="editor-right panel creature-panel">${right}<section class="part-detail" data-creature-abilities>${creatureAbilitiesMarkup()}</section></aside><div class="editor-body-name"><div class="body-selection-label" role="status">${creaturePanel==='skin'?'Náhled povrchu':node?'Obratel '+(g.body.spine.indexOf(node)+1):joint?'Kloub '+(part!.limb!.joints.indexOf(joint)+1):part?editorAdaptation(part.kind).name:'Vyber madlo nebo část'}</div><h3>${escape(g.name)}</h3><span class="tiny">${g.parts.length} částí · ${g.body.spine.length} obratlů</span></div>${vehicleEditing?vehicleEditorFooter():libraryEditing?libraryEditorFooter():`<footer class="editor-footer panel"><div><span class="eyebrow">${state.journey.legacy?COPY.generationPrice:JOURNEY_UI_COPY.constructionBudget}</span><div class="cost">${editorPrice(quote)} <span class="tiny">/ ${quote.available} DNA</span></div><small>${editorPriceNote(quote)}</small></div><div class="editor-validation" role="status">${escape(editorMessage||quote.errors.join(' '))}</div><div class="row">${button('cancel-editor',COPY.cancel)}${button('confirm-editor',COPY.confirmGeneration,true,quote.ok?'':'disabled')}</div></footer>`}`;
 ui.querySelector<HTMLElement>('.editor-left')!.scrollTop=leftScroll;ui.querySelector<HTMLElement>('.editor-right')!.scrollTop=rightScroll;
 refreshCreatureTrialControls();
 if(selection?.kind==='end')ui.querySelector('.creature-slot')?.scrollIntoView({block:'nearest'});
}
function mutateCreature(change:(g:ReturnType<typeof creatureGenome>)=>void,finish=true){editCreatureSkeleton(creatureEdit,change,finish);draft=fromGenome(creatureEdit.draft);editorValuesDirty=true;}
function creatureAction(command:string,arg:string){
 if(command==='creature-open'){skeletonMode=true;creaturePanel='body';creatureEdit.selection={kind:'spine',nodeId:creatureGenome().body.spine[3]?.id??creatureGenome().body.spine[0].id};}
 else if(command==='creature-vary'){mutateCreature(varyMantle);editorMessage='';}
 else if(command==='creature-look'){mutateCreature(g=>applyMantleLook(g,Number(arg)));editorMessage='';}
 else if(command==='creature-panel'){creaturePanel=arg as typeof creaturePanel;}
 else if(command==='creature-view'){creatureView=arg as typeof creatureView;creatureTrial.suspend();}
 else if(command==='creature-spine'){creatureEdit.selection={kind:'spine',nodeId:arg};creaturePanel='body';selected=null;}
 else if(command==='creature-joint'&&selected){creatureEdit.selection={kind:'joint',partId:selected,jointId:arg};}
 else if(command==='creature-end'&&selected){creatureEdit.selection={kind:'end',partId:selected};}
 else {const selection=creatureEdit.selection;let changed=false;mutateCreature(g=>{
  if(selection?.kind==='spine'){if(command==='creature-insert-spine'){const id=insertCreatureSpine(g,selection.nodeId,creatureIds);if(id){creatureEdit.selection={kind:'spine',nodeId:id};changed=true;}}else if(command==='creature-remove-spine'){const axial=g.body.spine.find(n=>n.id===selection.nodeId)!.axial;changed=removeCreatureSpine(g,selection.nodeId);if(changed)creatureEdit.selection={kind:'spine',nodeId:g.body.spine.reduce((a,b)=>Math.abs(a.axial-axial)<Math.abs(b.axial-axial)?a:b).id};}}
  if(selection?.kind==='joint'){const p=g.parts.find(p=>p.id===selection.partId)!;if(command==='creature-insert-joint'){const id=insertCreatureJoint(p,selection.jointId,creatureIds,g);if(id){creatureEdit.selection={...selection,jointId:id};changed=true;}}else if(command==='creature-remove-joint'){changed=removeCreatureJoint(p,selection.jointId);if(changed)creatureEdit.selection={...selection,jointId:p.limb!.joints[0].id};}}
 });editorMessage=changed?'':CC.limit;}
 editor();
}
function addCreaturePart(kind:AdaptationId){const g=creatureGenome();if(!editorHasPart(kind)||!canAddCreaturePart(g,kind)||getAdaptation(kind).stage>editorLimitStage())return;if(creatureEdit.draft.version===1&&!['legs','arms'].includes(kind)&&canAddCreaturePart(creatureEdit.draft,kind)){edit(g=>{if(g.kind!=='organism')return;const id=creatureIds(toGenome(g),'part');g.parts.push({id,kind,...attachmentDefaults(g,kind),scale:1,mirrored:kind==='fins'});selected=id;creatureEdit.selection={kind:'part',partId:id};});return;}mutateCreature(g=>{const id=creatureIds(g,'part');g.parts.push({id,kind,...attachmentDefaults({...g,kind:'organism'},kind),scale:1,mirrored:['legs','arms','fins'].includes(kind),...(['legs','arms'].includes(kind)?{limb:defaultCreatureLimb(kind as 'legs'|'arms')}: {})});selected=id;creatureEdit.selection={kind:'part',partId:id};});editor();}
function applyCreatureInput(input:EditorValueInput){
 const key=input.dataset.creature!,value=input.type==='checkbox'?(input as HTMLInputElement).checked:input instanceof HTMLSelectElement?input.value:Number(input.value);if(typeof value==='number'&&!Number.isFinite(value))return;
 if(editorValueEdit&&editorValueEdit.input!==input)finishEditorInput();if(!editorValueEdit){beginCreatureEdit(creatureEdit);editorValueEdit={input,before:null};}
 const selection=creatureEdit.selection;
 const classic=['length','width','hue','pattern'].includes(key)||key.startsWith('part.');
 if(classic){edit(g=>{if(['length','width','hue','pattern'].includes(key))(g as unknown as Record<string,unknown>)[key]=Number(value);else{const p=g.parts.find(p=>p.id===selected);if(p)(p as unknown as Record<string,unknown>)[key.slice(5)]=value;}},false,true);}
 else mutateCreature(g=>{
  if(['length','width','hue','pattern'].includes(key))(g as unknown as Record<string,unknown>)[key]=Number(value);
  else if(key.startsWith('skin.'))(g.body.skin as unknown as Record<string,unknown>)[key.slice(5)]=value;
  else if(key.startsWith('node.')&&selection?.kind==='spine'){const n=g.body.spine.find(n=>n.id===selection.nodeId)!;if(key==='node.axial'&&(n===g.body.spine[0]||n===g.body.spine.at(-1)))return;(n as unknown as Record<string,unknown>)[key.slice(5)]=value;}
  else{const p=g.parts.find(p=>p.id===selected);if(!p)return;
   if(key.startsWith('part.'))(p as unknown as Record<string,unknown>)[key.slice(5)]=value;
   else if(key.startsWith('joint.')&&p.limb&&selection?.kind==='joint'){const j=p.limb.joints.find(j=>j.id===selection.jointId)!;if(key==='joint.radius')j.radius=Number(value);else j.offset[key.slice(6) as 'x'|'y'|'z']=Number(value);}
   else if(p.limb&&key==='end.kind'){p.limb.end=value==='none'?{kind:'none'}:p.kind==='legs'?{kind:'foot',style:'pad',scale:1}:{kind:'hand',style:'palm',scale:1};}
   else if(p.limb&&p.limb.end.kind!=='none')(p.limb.end as unknown as Record<string,unknown>)[key.slice(4)]=value;
  }
 },false);
 if(input instanceof HTMLSelectElement||input.type==='checkbox'){finishEditorInput();editor();}else refreshEditorHistory();
}
function moveCreatureHandle(x:number,y:number){const gesture=creatureGesture;if(!gesture||pointerTravel<3)return;const delta=graphics.creatureHandleDelta(gesture.drag,x,y);if(!delta)return;const source=gesture.source.version===2?gesture.source:upgradeCreatureGenome(gesture.source),selection=gesture.handle.selection,q=(v:number)=>Math.round(v/.05)*.05;
 mutateCreature(g=>{if(selection.kind==='spine'){const i=g.body.spine.findIndex(n=>n.id===selection.nodeId),n=g.body.spine[i],before=source.body.spine[i];n.bend=clamp(q(before.bend+delta.y/g.width),-2.5,2.5);if(i>0&&i<g.body.spine.length-1)n.axial=clamp(q(before.axial+delta.z/(1.76*g.length)),g.body.spine[i-1].axial+.080001,g.body.spine[i+1].axial-.080001);}
 else if(selection.kind==='joint'){const p=g.parts.find(p=>p.id===selection.partId)!,j=p.limb!.joints.find(j=>j.id===selection.jointId)!,before=source.parts.find(p=>p.id===selection.partId)!.limb!.joints.find(j=>j.id===selection.jointId)!;for(const axis of ['x','y','z'] as const)j.offset[axis]=clamp(q(before.offset[axis]+delta[axis]/p.scale),-4.5,4.5);}
 },false);
}
function creatureKey(e:KeyboardEvent):boolean {if((e.target as HTMLElement).matches('input,select,textarea')||creatureView!=='build'||creaturePanel==='skin'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)||!creatureEdit.selection)return false;e.preventDefault();finishEditorInput();const selection=creatureEdit.selection,amount=e.code==='ArrowLeft'||e.code==='ArrowDown'?-.05:.05;
 mutateCreature(g=>{if(selection.kind==='spine'){const n=g.body.spine.find(n=>n.id===selection.nodeId);if(n){const key=e.shiftKey?'width':e.code==='ArrowUp'||e.code==='ArrowDown'?'bend':'axial';if(key==='axial'&&(n===g.body.spine[0]||n===g.body.spine.at(-1)))return;n[key]=Number((n[key]+amount).toFixed(4));}}else if(selection.kind==='joint'){const j=g.parts.find(p=>p.id===selection.partId)?.limb?.joints.find(j=>j.id===selection.jointId);if(j){const axis=e.shiftKey?'x':e.code==='ArrowUp'||e.code==='ArrowDown'?'y':'z';j.offset[axis]=Number((j.offset[axis]+amount).toFixed(4));}}});editor();return true;
}

function editor(){if(cellAdaptationDraft&&(draft.kind!=='organism'||!canChooseCellAdaptation(state,toGenome(draft),cellAdaptationDraft)))cellAdaptationDraft=undefined;if(creatureAvailable()&&skeletonMode){creatureEditor();return;}graphics.creatureSelection=null;graphics.creatureConstruction=false;graphics.hideHandles=false;const leftScroll=ui.querySelector<HTMLElement>('.editor-left')?.scrollTop??0,rightScroll=ui.querySelector<HTMLElement>('.editor-right')?.scrollTop??0;const vehicle=draft.kind==='vehicle',s=draft.kind==='organism'?creaturePreview().stats:computeStats(bodyDraft()),old=statsFor(state.player.genome),validation=editorQuote(draft);const part=draft.parts.find(p=>p.id===selected);const spec=part?editorAdaptation(part.kind):null;
 ui.innerHTML=`<header class="editor-heading"><div class="eyebrow">${vehicle?MACHINE_COPY.blueprint:libraryEditing?'KNIHOVNA TVORŮ':COPY.editorGeneration(state.player.generation+1)}</div><h2>${vehicle?MACHINE_COPY.editor:COPY.editorTitle}</h2></header><div class="editor-tools"><button class="icon-btn" data-action="undo" title="${COPY.undo}" ${historyUndo().length?'':'disabled'}>↶</button><button class="icon-btn" data-action="redo" title="${COPY.redo}" ${historyRedo().length?'':'disabled'}>↷</button><button class="icon-btn" data-action="cancel-editor" title="${COPY.cancelEdits}">×</button></div><div class="editor-center-caption">${COPY.editorOrbit}<br>${vehicle?MACHINE_COPY.drag:COPY.editorDrag}<div class="preview-controls" aria-label="${EDITOR_PREVIEW_COPY.label}">${(['idle','move','feed'] as const).map(v=>`<button data-action="preview:${v}" aria-pressed="${graphics.previewMode===v}">${vehicle&&v==='feed'?MACHINE_COPY.previewWork:!vehicle&&reefBodyEnabled(state,editorStage())&&has(bodyDraft(),'filter')&&v==='feed'?'Čerpání / krmení':EDITOR_PREVIEW_COPY[v]}</button>`).join('')}</div></div>${!vehicle&&state.stage>0?`<div class="editor-medium preview-controls"><button data-action="medium:1" aria-pressed="${editorStage()===1}">${EDITOR_PREVIEW_COPY.waterMedium}</button><button data-action="medium:2" aria-pressed="${editorStage()===2}">${EDITOR_PREVIEW_COPY.landMedium}</button></div>`:''}<aside class="editor-left panel"><span class="eyebrow">${vehicle?MACHINE_COPY.catalog:COPY.adaptations}</span><div class="category-tabs">${Object.entries(vehicle?{all:COPY.all,...MACHINE_COPY.categories}:categoryLabels).map(([key,label])=>`<button data-action="category:${key}" class="${category===key?'active':''}">${label}</button>`).join('')}</div>${editorCatalog().filter(a=>category==='all'||category===a.category).map(a=>editorAdaptation(a.id)).map(a=>`<button class="part-card" data-action="add:${a.id}" title="${escape(a.description+' '+a.tradeoff)}" ${a.stage>editorLimitStage()||draft.parts.filter(p=>p.kind===a.id).length>=a.max||!a.eligible?'disabled':''}><span class="glyph">${glyphs[a.id]}</span><span><strong>${a.name}</strong><small>${a.stage>editorLimitStage()?COPY.unlockStage(a.stage+1):escape(discoveryDescription(state,a.id as AdaptationId)??a.description)}</small></span><em title="${['legs','fins'].includes(a.id)?COPY.pairPrice:COPY.organPrice}">${Math.ceil(a.cost*(['legs','fins'].includes(a.id)?1.6:1))}</em></button>`).join('')}</aside><aside class="editor-right panel"><span class="eyebrow">${draft.kind==='vehicle'?carrierName(draft.carrier):COPY.yourOrganism}</span>${vehicleEditing?`<label>Popis<input id="vehicle-description" maxlength="280" value="${escape(vehicleEditing.description)}"></label>`:libraryEditing?libraryDescription():''}<label>${vehicle?MACHINE_COPY.designName:libraryEditing?'Jméno tvora':COPY.lineageName}<input data-genome="name" maxlength="32" value="${escape(draft.name)}" style="width:100%;margin-top:7px"></label>${slider('length',vehicle?MACHINE_COPY.length:COPY.bodyLength,draft.length,.65,2.4,.05,'genome')}${slider('width',vehicle?MACHINE_COPY.width:COPY.bodyWidth,draft.width,.55,1.8,.05,'genome')}${draft.kind==='organism'?bodyShapeMarkup(draft,selectedSpine):''}${creatureAvailable()?button('creature-open',CC.open):''}${draft.kind==='organism'&&!libraryEditing?cellAdaptationEditor(state,toGenome(draft),cellAdaptationDraft):''}<div class="part-list">${draft.parts.map(p=>`<button class="part-chip ${p.id===selected?'active':''}" data-action="select:${p.id}" title="${editorAdaptation(p.kind).name}">${glyphs[p.kind]} ${editorAdaptation(p.kind).name}</button>`).join('')}</div>${part&&spec?`<div class="part-detail"><h3>${spec.name}</h3><p class="tiny" style="line-height:1.6">${spec.tradeoff}${!state.journey.legacy&&part.kind==='jaw'?' '+EDITOR_PREVIEW_COPY.jawContact:''}</p>${slider('axial',vehicle?MACHINE_COPY.axial:COPY.axialPosition,part.axial,-1,1,.02,'part')}${slider('angle',vehicle?MACHINE_COPY.angle:COPY.angularPosition,part.angle,-Math.PI,Math.PI,.04,'part')}${slider('scale',vehicle?MACHINE_COPY.partSize:COPY.organSize,part.scale,.55,1.65,.05,'part')}<label class="row"><input data-part="mirrored" type="checkbox" ${part.mirrored?'checked':''}>${COPY.symmetry}</label><button class="secondary wide danger" data-action="remove" style="padding:10px">${COPY.removePart}</button></div>`:''}<div class="part-detail"><h3>${vehicle?MACHINE_COPY.consequences:COPY.bodyConsequences}</h3>${editorStatRows().map(([name,v,before,unit])=>`<div class="stat-row"><span>${name}</span><b>${Number(v).toFixed(1)}${unit}<em>${editorStatDelta(Number(v),Number(before))}</em></b></div>`).join('')}<div class="tiny" data-editor-diet style="line-height:1.6">${vehicle?machineMassLabel():COPY.food+': '+s.diet.map(d=>FOOD_LABEL[d]).join(', ')}</div></div><div class="part-detail"><span class="eyebrow">${COPY.cosmetic}</span>${slider('hue',COPY.hue,draft.hue,0,360,1,'genome')}<label>${COPY.pattern}<select data-genome="pattern" style="width:100%;margin-top:5px">${[COPY.pearls,COPY.stripes,COPY.spots,COPY.veins].map((v,i)=>`<option value="${i}" ${draft.pattern===i?'selected':''}>${v}</option>`).join('')}</select></label></div></aside><div class="editor-body-name">${vehicle?'':'<div class="body-selection-label" data-body-selection role="status"></div>'}<h3>${escape(draft.name)}</h3><span class="tiny">${vehicle?machineMassLabel():COPY.anatomySummary(draft.parts.length,s.mass,s.abilities.length)}</span></div><div class="editor-consequences panel" id="editor-consequences">${compactConsequences(s,old)}</div>${vehicleEditing?vehicleEditorFooter():libraryEditing?libraryEditorFooter():`<footer class="editor-footer panel"><div><span class="eyebrow">${vehicle?MACHINE_COPY.build:state.journey.legacy?COPY.generationPrice:JOURNEY_UI_COPY.constructionBudget}</span><div class="cost">${editorPrice(validation)} <span class="tiny">/ ${draft.kind==='vehicle'?Math.floor(validation.available):validation.available} ${draft.kind==='vehicle'?MACHINE_COPY.currency:'DNA'}</span></div><small>${editorPriceNote(validation)}</small></div><div class="editor-validation">${escape(editorMessage||validation.errors.join(' '))}</div><div class="row">${button('cancel-editor',COPY.cancel)}${button('confirm-editor',vehicle?MACHINE_COPY.build:COPY.confirmGeneration,true,validation.ok?'':'disabled')}</div></footer>`}`;
 if (!libraryEditing && draft.kind === 'organism' && hudLayout.cellGuideEnabled) guideBodyEditor(ui, state, draft);
 refreshEditorSelection();
 ui.querySelector<HTMLElement>('.editor-left')!.scrollTop=leftScroll;ui.querySelector<HTMLElement>('.editor-right')!.scrollTop=rightScroll;
}
function refreshEditorSelection(){
 if(creatureAvailable()&&skeletonMode){graphics.creatureSelection=creatureEdit.selection;graphics.selectedPart=creatureEdit.selection&&'partId' in creatureEdit.selection?creatureEdit.selection.partId:null;const index=creatureEdit.selection?.kind==='spine'&&draft.kind==='organism'&&draft.version===2?draft.body.spine.findIndex(n=>n.id===(creatureEdit.selection as {nodeId:string}).nodeId):-1;graphics.selectedSpine=index>=0?index:null;return;}
 const body=draft.kind==='organism'&&editingBody;
 graphics.selectedPart=body?null:selected;graphics.selectedSpine=body?selectedSpine:null;
 const label=ui.querySelector<HTMLElement>('[data-body-selection]');
 if(label){label.textContent=body?`Upravuješ článek ${selectedSpine+1} ze 7${selectedSpine===0?' · ocas':selectedSpine===6?' · hlava':''}`:'Upravuješ orgán · kliknutím na tělo vyber článek';label.classList.toggle('active',body);}
 for(const button of ui.querySelectorAll<HTMLButtonElement>('[data-action^="spine-select:"]'))button.setAttribute('aria-pressed',String(body&&Number(button.dataset.action?.split(':')[1])===selectedSpine));
 for(const button of ui.querySelectorAll<HTMLElement>('.part-chip'))button.classList.toggle('active',!body&&button.dataset.action===`select:${selected}`);
}
function bodyDraft():Genome{return draft.kind==='organism'?creaturePreview().genome:state.player.genome;}
function editorCatalog(){if(creatureAvailable()&&skeletonMode)return CREATURE_ADAPTATIONS.map(a=>({...a,eligible:editorHasPart(a.id)&&canAddCreaturePart(creatureEdit.draft.version===2?creatureEdit.draft:upgradeCreatureGenome(creatureEdit.draft),a.id)}));return draft.kind==='vehicle'?constructionParts(draft.carrier).map(a=>({...a,stage:4,eligible:constructionPartAllowed(a.id,draft.kind==='vehicle'?draft.carrier:'tank')})):ADAPTATIONS.map(a=>({...a,eligible:editorHasPart(a.id)}));}
function editorAdaptation(kind:AdaptationId|VehiclePartId|SeaPartId){if(draft.kind==='vehicle')return {...vehiclePart(kind as VehiclePartId),stage:4,eligible:constructionPartAllowed(kind as VehiclePartId|SeaPartId,draft.carrier)};const spec=getAdaptation(kind as AdaptationId);return {...(reefBodyEnabled(state,editorStage())?{...spec,...REEF_ADAPTATION_COPY[kind as AdaptationId]}:spec),eligible:editorHasPart(kind as AdaptationId)};}
function editorQuote(g:Blueprint){if(g.kind==='vehicle'){if(vehicleEditing){const errors=validateConstruction(g);return {ok:!errors.length,errors,cost:vehicleCost(g),available:0,remaining:0};}if(g.carrier==='boat'){const reason=boatQuote(state,g);return {ok:!reason,errors:reason?[reason]:[],cost:vehicleCost(g),available:activeMachines(state)?.resource??0,remaining:(activeMachines(state)?.resource??0)-vehicleCost(g)};}const q=quoteVehicle(g,activeMachines(state)?.resource??0,activeMachines(state)?.airUnlocked??false);if(activeField(state)||atSea(state)){q.ok=false;q.errors.push('S výrobou se vrať do domácí dílny.');}return q;}const preview=g===draft?creaturePreview():deriveCreaturePreview(toGenome(g)),genome=preview.genome;if(libraryEditing){const errors=creationGenomeErrors(genome);return {ok:!errors.length,errors,cost:0,available:0,remaining:0};}if(!state.journey.legacy)return quoteJourneyEvolution(state,genome,preview.anatomy);const result=validateMutation(state.player.genome,genome,state.stage,state.player.dna-6,preview.anatomy);return {...result,cost:result.cost+6,available:state.player.dna,remaining:state.player.dna-result.cost-6};}
function editorPrice(q:ReturnType<typeof editorQuote>){return 'priceAvailable' in q&&q.priceAvailable===false?'Nedostupná':q.cost;}
function editorPriceNote(q:ReturnType<typeof editorQuote>){if(vehicleEditing)return `Uložení návrhu zdarma · výroba v kampani ${q.cost} jantaru.`;if(libraryEditing)return 'Samostatný výtvor · bez spotřeby DNA kampaně.';if('priceAvailable' in q&&q.priceAvailable===false)return 'Zbývající alokace: nedostupná.';return draft.kind==='vehicle'?MACHINE_COPY.constructionNote(Math.max(0,q.remaining)):state.journey.legacy?COPY.mutationPrice(q.cost-6):JOURNEY_UI_COPY.constructionNote(Math.max(0,q.remaining));}
function machineMassLabel(){if(draft.kind!=='vehicle')return '';const stats=vehicleStats(draft);return `${MACHINE_COPY.mass}: ${stats.mass.toFixed(1)} / ${stats.capacity}`;}
function editorStatRows():[string,number,number,string][]{if(draft.kind==='vehicle'){const stats=vehicleStats(draft);return [[MACHINE_COPY.durability,stats.durability,stats.durability,''],[MACHINE_COPY.power,stats.power,stats.power,''],[MACHINE_COPY.speed,stats.speed,stats.speed,' m/s']];}const s=creaturePreview().stats,old=statsFor(state.player.genome);return [[editorStage()===2?EDITOR_PREVIEW_COPY.walk:EDITOR_PREVIEW_COPY.swim,visibleSpeed(draft),visibleSpeed(state.player.genome),' m/s'],[COPY.turning,visibleTurn(draft),visibleTurn(state.player.genome),' rad/s'],[COPY.protection,s.armor*100,old.armor*100,'%'],[COPY.perception,s.sense,old.sense,' m'],[COPY.metabolism,s.metabolism,old.metabolism,'×']];}
function editorStage(){return graphics.previewStage??state.stage;}
function editorMotion(genome:Genome){if(genome.version===2&&editorStage()>=2&&draft.kind==='organism'&&genome!==state.player.genome){const c=creaturePreview().capabilities;if(c)return {...c.walk,verticalThrust:0};}return reefBodyEnabled(state,editorStage())?reefBodyProfile(genome).motion:locomotionProfile(genome,editorStage(),state.journey.legacy,draft.kind==='organism'&&genome!==state.player.genome?creaturePreview().anatomy:undefined);}
function visibleSpeed(genome:Genome|Blueprint){return 'kind' in genome&&genome.kind==='vehicle'?vehicleStats(genome).speed:editorMotion(genome as Genome).speed;}
function visibleTurn(genome:Genome|Blueprint){return 'kind' in genome&&genome.kind==='vehicle'?1:editorMotion(genome as Genome).turnRate;}
function editorStatDelta(value:number,previous:number){const rounded=Number((value-previous).toFixed(1));return rounded===0?COPY.unchanged:`${rounded>0?'+':''}${rounded.toFixed(1)}`;}
function compactConsequences(s:ReturnType<typeof computeStats>,old:ReturnType<typeof computeStats>){if(draft.kind==='vehicle')return editorStatRows().map(([name,value,_previous,unit])=>`<span>${name}<b>${value.toFixed(1)}${unit}</b></span>`).join('')+`<span>${machineMassLabel()}</span>`;if(reefBodyEnabled(state,editorStage()))return reefBodyComparisonMarkup(bodyDraft(),state.world);return [[editorStage()===2?EDITOR_PREVIEW_COPY.walk:EDITOR_PREVIEW_COPY.swim,visibleSpeed(draft),visibleSpeed(state.player.genome),' m/s'],[COPY.consumption,s.metabolism,old.metabolism,'×'],[COPY.protection,s.armor*100,old.armor*100,'%']].map(([name,v,prev,unit])=>`<span>${name}<b>${Number(v).toFixed(1)}${unit}</b><small>${editorStatDelta(Number(v),Number(prev))}</small></span>`).join('')+`<span>${state.journey.legacy?EDITOR_PREVIEW_COPY.reach:EDITOR_PREVIEW_COPY.collectionReach}<b>${functionalProfile(bodyDraft(),creaturePreview().anatomy).feedReach.toFixed(1)} m</b></span><span class="compact-diet">${COPY.food}<b>${s.diet.map(d=>FOOD_LABEL[d]).join(' · ')}</b></span>`;}
function refreshEditorValues(){editorValuesDirty=false;
 const phenotype=draft.kind==='organism'?creaturePreview().stats:computeStats(bodyDraft()),previous=statsFor(state.player.genome),validation=editorQuote(draft);
 const name=ui.querySelector('.editor-body-name h3');if(name)name.textContent=draft.name;
 const anatomy=ui.querySelector('.editor-body-name .tiny');if(anatomy)anatomy.textContent=draft.kind==='vehicle'?machineMassLabel():COPY.anatomySummary(draft.parts.length,phenotype.mass,phenotype.abilities.length);
 const diet=ui.querySelector('[data-editor-diet]');if(diet&&draft.kind==='vehicle')diet.textContent=machineMassLabel();
 const part=draft.parts.find(p=>p.id===selected);
 if(skeletonMode&&draft.kind==='organism'){
  const g=creatureGenome(),selection=creatureEdit.selection,node=selection?.kind==='spine'?g.body.spine.find(n=>n.id===selection.nodeId):undefined,part=g.parts.find(p=>p.id===selected),joint=selection?.kind==='joint'?part?.limb?.joints.find(j=>j.id===selection.jointId):undefined;
  for(const input of ui.querySelectorAll<EditorValueInput>('[data-creature]')){
   if(input===document.activeElement)continue;const key=input.dataset.creature!,[group,field]=key.split('.');let value:unknown;
   if(!field)value=g[key as 'length'|'width'|'hue'|'pattern'];
   else if(group==='node')value=node?.[field as 'axial'|'width'|'height'|'bend'];
   else if(group==='part')value=part?.[field as 'axial'|'angle'|'scale'|'mirrored'];
   else if(group==='joint')value=field==='radius'?joint?.radius:joint?.offset[field as 'x'|'y'|'z'];
   else if(group==='skin')value=g.body.skin[field as keyof typeof g.body.skin];
   else if(group==='end')value=(part?.limb?.end as unknown as Record<string,unknown>|undefined)?.[field];
   if(value===undefined)continue;if(input.type==='checkbox')(input as HTMLInputElement).checked=Boolean(value);else input.value=typeof value==='number'?String(Number(value.toFixed(4))):String(value);
  }
 }
 const abilities=ui.querySelector('[data-creature-abilities]');if(abilities)abilities.innerHTML=creatureAbilitiesMarkup();
 const price=ui.querySelector('[data-creature-price]');if(price&&part&&draft.kind==='organism')price.textContent=creaturePartInvestment(part as Part).toFixed(1)+' DNA';
 for(const input of ui.querySelectorAll<HTMLInputElement>('input[type="range"][data-genome],input[type="range"][data-part]')){const key=input.dataset.genome??input.dataset.part;const value=key==='length'||key==='width'||key==='hue'?draft[key]:part&&(key==='axial'||key==='angle'||key==='scale')?part[key]:null;if(value===null)continue;if(Number(input.value)!==value)input.value=String(value);const label=input.closest('label')?.querySelector('.row span:last-child');if(label)label.textContent=value.toFixed(2);}
 if(draft.kind==='organism'&&!skeletonMode){const selector=ui.querySelector('.spine-selector');if(selector)selector.innerHTML=spineSelector(draft,selectedSpine);for(const input of ui.querySelectorAll<HTMLInputElement>('input[data-spine]')){const key=input.dataset.spine as 'width'|'height'|'bend',value=(draft.spine??neutralSpine())[selectedSpine][key];const label=input.closest('label')?.querySelector('.row span:last-child');if(label)label.textContent=value.toFixed(2);}}
 refreshEditorSelection();
 const cost=ui.querySelector('.editor-footer .cost');if(cost)cost.innerHTML=`${editorPrice(validation)} <span class="tiny">/ ${draft.kind==='vehicle'?Math.floor(validation.available):validation.available} ${draft.kind==='vehicle'?MACHINE_COPY.currency:'DNA'}</span>`;
 const note=ui.querySelector('.editor-footer small');if(note)note.textContent=editorPriceNote(validation);
 const confirm=ui.querySelector<HTMLButtonElement>('[data-action="confirm-editor"]');if(confirm)confirm.disabled=!validation.ok;
 const errors=ui.querySelector('.editor-validation');if(errors)errors.textContent=validation.errors.join(' ');
 const compact=ui.querySelector('#editor-consequences');if(compact)compact.innerHTML=compactConsequences(phenotype,previous);
 const rows=ui.querySelectorAll('.stat-row b');
 editorStatRows().forEach(([_name,value,old,unit],i)=>{if(rows[i])rows[i].innerHTML=`${value.toFixed(1)}${unit}<em>${editorStatDelta(value,old)}</em>`;});
 refreshEditorHistory();
 refreshBodyEditorGuide(ui);
}
function slider(key:string,label:string,value:number,min:number,max:number,step:number,kind:string){return `<label><span class="row spread"><span>${label}</span><span>${value.toFixed(2)}</span></span><input data-${kind}="${key}" aria-label="${label}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;}
function death(){showModal(COPY.deathTitle,`<p>${escape(state.deathReason)}</p><p>${COPY.deathHelp}</p>${button('recover',COPY.recover,true)}`);}
function won(){if(currentPlanet()){showModal(PLANET_COPY.victory,`<p>${PLANET_COPY.ready}</p><div class="lineage">${state.lineage.map(l=>`<div class="lineage-item"><strong>${COPY.lineageStep(l.generation,CHAPTERS[l.stage].short)}</strong>${escape(l.event)}</div>`).join('')}</div>${button('space-continue','Pokračovat ke hvězdám',true)}${button('sandbox',PLANET_COPY.sandbox)}${button('export',COPY.export)}`,true);return;}showModal(COPY.victoryTitle,`${speciesInheritanceMarkup(state)}${lineageHistoryMarkup(state)}<div class="eyebrow">${COPY.lineageVictory(escape(state.player.genome.name))}</div><p>${creatureStageEnding(state)??(state.campaign.finale==='restoration'?COPY.restorationEnding:state.campaign.finale==='predator'?COPY.predatorEnding:COPY.migrationEnding)}</p><div class="row spread"><span class="tiny">${COPY.generationCount(state.player.generation)}</span><span class="tiny">${COPY.mealAndHuntCount(state.player.meals,state.player.kills)}</span><span class="tiny">${COPY.simulationMinutes(Math.round(state.tick/3600))}</span></div><div class="lineage">${state.lineage.map(l=>`<div class="lineage-item"><strong>${COPY.lineageStep(l.generation,CHAPTERS[l.stage].short)}</strong>${escape(l.event)}</div>`).join('')}</div><div class="row">${button('sandbox',COPY.sandbox,true)}${button('menu',COPY.newLineage)}</div><p class="tiny">${ERA_COPY.continueToTribeHelp}</p><div class="row">${button('continue-era',ERA_COPY.continueToTribe)}</div><p class="tiny" style="margin-top:17px">${COPY.victoryHelp}</p>`,true);}
function library(){
 try{const result=readCreatureLibrary(localStore);libraryEntries=result.entries;showModal('Knihovna tvorů',creatureLibraryMarkup(libraryEntries,returnMode==='game')+(result.problems.length?'<p class="error">'+escape(result.problems.join(' '))+'</p>':''),true);}
 catch(error){libraryEntries=[];showModal('Knihovna tvorů',`<p class="error">${escape((error as Error).message)}</p>`,true);}
}
function campaignVehicles():VehicleConstruction[]{return returnMode==='game'?[...(activeMachines(state)?.blueprints.map(b=>b.blueprint)??[]),...(state.maritime?.vessel?[state.maritime.vessel.blueprint]:[])]:[];}
function vehicles(){
 try{const result=readVehicleLibrary(localStore);vehicleEntries=result.entries;showModal('Knihovna vozidel',vehicleLibraryMarkup(vehicleEntries,campaignVehicles(),!inSpace(state)&&returnMode==='game'&&state.stage>=4)+(result.problems.length?`<p class="error">${escape(result.problems.join(' '))}</p>`:''),true);}
 catch(error){vehicleEntries=[];showModal('Knihovna vozidel',`<p class="error">${escape((error as Error).message)}</p>`,true);}
}
function openVehicleDraft(g:VehicleConstruction){
 libraryEditing=null;skeletonMode=false;graphics.previewStage=2;editingBody=false;editorValueEdit=null;editorRangePointer=null;
 draft=cloneBlueprint(g);if(draft.carrier==='boat')draft.version=3;
 selected=draft.parts[0]?.id??null;undo=[];redo=[];editorMessage='';category='all';switchMode('editor');
}
function vehicleEditorFooter(){const q=editorQuote(draft);return `<footer class="editor-footer panel"><div><b>Samostatné vozidlo</b><br><small>${editorPriceNote(q)}</small></div><div class="editor-validation" role="status">${escape(editorMessage||q.errors.join(' '))}</div><div class="row">${button('cancel-editor',COPY.cancel)}${button('confirm-editor','Uložit vozidlo',true,q.ok?'':'disabled')}</div></footer>`;}
function vehicleAction(command:string,id:string){
 try{
  const entry=vehicleEntries.find(c=>c.id===id);
  if(command==='vehicle-new'&&['tank','air','boat'].includes(id)){vehicleEditing={description:''};vehicleLibraryBuild=false;openVehicleDraft(id==='boat'?editableBoat():initialVehicle(id as Carrier,'restoration'));return;}
  if(command==='vehicle-edit'&&entry){vehicleEditing={original:entry,description:entry.description};vehicleLibraryBuild=false;openVehicleDraft(entry.blueprint);return;}
  if(command==='vehicle-use'&&entry&&!inSpace(state)&&returnMode==='game'&&state.stage>=4){vehicleEditing=null;vehicleLibraryBuild=true;openVehicleDraft(entry.blueprint);return;}
  if(command==='vehicle-capture'){const g=campaignVehicles()[Number(id)];if(g){saveVehicleCreation(localStore,g,`Návrh z linie ${state.seed}`);modalError='Konstrukce uložena.';}}
  if(command==='vehicle-export'&&entry){const url=URL.createObjectURL(new Blob([serializeVehicleCreation(entry)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`lumavora-vehicle-${entry.id}.json`;try{a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}modalError='Vozidlo exportováno.';}
  if(command==='vehicle-delete'&&entry&&confirm(`Odstranit návrh „${entry.blueprint.name}“? Postavená vozidla zůstanou zachována.`)){deleteVehicleCreation(localStore,entry);modalError='Návrh odstraněn.';}
 }catch(error){modalError=(error as Error).message;}
 vehicles();
}
function libraryDescription(){return `<label class="library-description">Popis<input id="library-description" maxlength="280" value="${escape(libraryEditing?.description??'')}"></label>`;}
function libraryEditorFooter(){const q=editorQuote(draft);return `<footer class="editor-footer panel"><div><b class="library-footer-label">Samostatný tvor</b><br><small>${editorPriceNote(q)}</small></div><div class="editor-validation" role="status">${escape(editorMessage||q.errors.join(' '))}</div><div class="row">${button('cancel-editor',COPY.cancel)}${button('confirm-editor','Uložit tvora',true,q.ok?'':'disabled')}</div></footer>`;}
function openLibraryEditor(genome:Genome,original?:CreatureCreation){
 vehicleEditing=null;vehicleLibraryBuild=false;
 libraryEditing={original,baseline:cloneGenome(genome),description:original?.description??''};graphics.previewStage=2;editingBody=true;selectedSpine=3;editorValueEdit=null;editorRangePointer=null;
 draft=fromGenome(genome);creatureEdit={draft:cloneGenome(genome),selection:null,undo:[],redo:[],before:null};skeletonMode=genome.version===2;creaturePanel='body';creatureView='build';selected=draft.parts[0]?.id??null;undo=[];redo=[];editorMessage='';category='all';switchMode('editor');
}
function libraryAction(command:string,id:string){
 if(mode!=='library')return;
 try{
  const entry=libraryEntries.find(c=>c.id===id);
  if(command==='library-new'){openLibraryEditor(generatedNpcGenome(SPECIES.find(s=>s.id==='bell')!,state.seed));return;}
  if(command==='library-capture'&&returnMode==='game'){saveCreation(localStore,state.player.genome,`Generace ${state.player.generation} · linie ${state.seed}`);modalError='Současný tvor uložen.';}
  else if(entry&&command==='library-edit'){openLibraryEditor(entry.genome,entry);return;}
  else if(entry&&command==='library-export'){const url=URL.createObjectURL(new Blob([serializeCreation(entry)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`lumavora-creature-${entry.id}.json`;try{a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}modalError='Soubor tvora exportován.';}
  else if(entry&&command==='library-delete'&&confirm(`Odstranit tvora „${entry.genome.name}“ z knihovny? Rozehrané linie jej zachovají.`)){deleteCreation(localStore,entry);modalError='Tvor odstraněn z knihovny.';}
 }catch(error){modalError=(error as Error).message;}
 library();
}
let passage:Passage|null=null;
let filmFrame:number|null=null;
let filmBlurred=false;
const filmKeys=new Set<string>();

function passageUI(){
 const {kind,still}=passage!.clock;
 ui.innerHTML=`<section class="passage" aria-label="Přechod do další etapy">
  <span role="status">${passages[kind].title}</span>
  <button type="button" data-action="skip-passage" aria-keyshortcuts="Escape Space Enter">Přeskočit <kbd>Esc</kbd></button>
 </section>`;
 if(!still)ui.querySelector('button')!.focus({preventScroll:true});
}

function endPassage(){
 const finished=passage;
 passage=null;
 filmFrame=null;
 finished?.dispose();
 switchMode('game');
}

function beginPassage(kind:PassageKind){
 // The destination is already committed and saved. This view may be skipped,
 // interrupted by a reload or lost with the graphics context at any point.
 filmFrame=null;
 filmBlurred=false;
 graphics.race=null;
 graphics.photograph=false;
 graphics.trackingPath=false;
 canvas.style.visibility='visible';
 for(const key of keys)filmKeys.add(key);
 filmKeys.add('KeyG');
 challenge.close();
 alignWaterView();
 try{
  const water=kind==='current'||kind==='surf';
  const view=water&&!settings.reducedMotion?graphics.takeWaterView(state):undefined;
  passage=new Passage(kind,graphics.renderer,settings,view);
  switchMode('passage');
 }catch(error){
  console.warn('Přechod nelze zobrazit.',error);
  endPassage();
 }
}

function drawPassage(dt:number){
 const film=passage;
 if(!film)return;
 try{
  const {clock}=film;
  clock.advance(dt,cue=>audio.play(cue));
  if(clock.done){endPassage();return;}
  const t=clock.seconds,left=clock.duration-t;
  const panel=ui.querySelector<HTMLElement>('.passage')!;
  const fade=(a:number)=>clamp(a,0,1);
  panel.style.setProperty('--bars',String(clock.still?0:Math.min(fade(t*2),fade(left*2))));
  panel.style.setProperty('--reveal',String(clock.still?0:Math.min(fade((clock.phase-.2)*2),fade((left-.35)*2))));
  film.render(state,shot=>{
   if(inSpace(state))spaceGraphics.render(graphics.renderer,state,graphics.yaw,graphics.pitch,graphics.zoom,settings.reducedMotion,aimedSpecimen(),settings.quality,!!shot,shot);
   else if(activeField(state))fieldGraphics.render(graphics.renderer,state,graphics.yaw,graphics.pitch,graphics.zoom,settings.reducedMotion,settings.quality,null,!!shot,undefined,shot);
   else graphics.render(state,dt,'game',undefined,null,undefined,shot);
  });
 }catch(error){
  console.warn('Přechod byl přerušen.',error);
  endPassage();
 }
}

function renderUI(){cellOverlay=null;ui.dataset.mode=mode;if(mode==='passage')passageUI();else if(mode==='lens'||mode==='album'){void fieldCamera.show(ui,mode);}else if(mode==='menu')menu();else if(mode==='game')hud();else if(mode==='editor')editor();else if(mode==='library')library();else if(mode==='vehicles')vehicles();else if(mode==='buildings')buildingsUI();else if(mode==='ships')shipsUI();else if(mode==='culture')culturalUI();else if(mode==='pause')pause();else if(mode==='journal')journal();else if(mode==='saves')saves();else if(mode==='help')help();else if(mode==='death')death();else won();}
let modalReturnAction:string|null=null;
function switchMode(next:typeof mode){planning.tempo.stop();if((mode==='lens'||mode==='album')&&next!=='lens'&&next!=='album')fieldCamera.close(graphics);if(next!=='game')delete ui.dataset.planning;
 // A help page, pause or photo must not start executing prepared orders.
 // Loading another save is handled by Planning.update on roster change.
 if(next==='menu'||next==='death'||next==='won')planning.clear();
 wayfinder.release();bearings.clear(ui);if(next==='menu'||next==='death'||next==='won'||next==='editor')challenge.close();if(next!==mode)saveImportSerial++;if(next!==mode)shipImportSerial++;if(mode==='ships'&&next!=='ships'){shipPreview?.dispose();shipPreview=null;shipStudio=null;}if(next!==mode)vehicleImportSerial++;pendingSpeciesAction=undefined;pointerPump=false;uiPointerHeld=false;keys.clear();interactionInput.clear();foraging.clear();simulationClock.reset();movingPointer=false;draggingPart=false;selectionBox.style.display='none';if(mode==='editor'&&next!=='editor'){creatureTrial.clear();graphics.creaturePreview=null;}if(mode==='culture'&&next!=='culture'){culturalEditor=null;graphics.culturePreview=null;graphics.previewStage=null;}if(mode==='buildings'&&next!=='buildings'){buildingPreview?.dispose();buildingPreview=null;buildingStudio=null;}mode=next;if(mode==='game')alignWaterView();syncSound();renderUI();if(next==='game'||next==='menu'){const target=modalReturnAction?ui.querySelector<HTMLElement>(`[data-action="${CSS.escape(modalReturnAction)}"]`):null;modalReturnAction=null;if(target?.getClientRects().length)target.focus({preventScroll:true});else if(next==='game')graphics.renderer.domElement.focus({preventScroll:true});}}
function openModal(next:'pause'|'journal'|'saves'|'help'|'library'){if(mode==='editor')return;if(mode==='menu'||mode==='game'){returnMode=mode;modalReturnAction=(document.activeElement as HTMLElement|null)?.dataset.action??null;}modalError='';switchMode(next);}
function startNew(){const value=Number((document.getElementById('seed') as HTMLInputElement|null)?.value??481516);if(!Number.isInteger(value)||value<0||value>4294967295)return;try{const library=readCreatureLibrary(localStore);state=createGame(value,false,true,true,true,true,true,buildNpcDesigns(library.entries,value),true,true,true);}catch(error){openModal('library');modalError=(error as Error).message;library();return;}enableMobilization(state,'birth');enableSpace(state);enableExpedition(state);enableBiosphere(state);enableForeignEcology(state);enableSpaceEconomy(state);enableSpaceEmpires(state);enableSpaceOutfit(state);enableSpaceExpansion(state);enableSpaceCombat(state);enableSpaceWars(state);enableSpaceEvents(state);enableSpaceDiscoveries(state);enableSpaceCore(state);makeCheckpoint(state);resetCommands();returnMode='game';graphics.yaw=0;graphics.zoom=25;autoSaveTick=0;persistState();switchMode('game');}
function persistState(){const result=saveGame(state);if(!result.ok&&inSpace(state)){state.space!.notice=result.error??COPY.saveFailed;return result;}if(!result.ok){if(navigation(state)&&(activeField(state)||navigation(state)!.mode==='global'))navigation(state)!.notice=result.error??COPY.saveFailed;else announce(state,result.error??COPY.saveFailed);}return result;}
function save(){const result=persistState();if(inSpace(state)){state.space!.notice=result.ok?COPY.saved:result.error??COPY.saveFailed;if(mode==='game')updateHud();else{modalError=state.space!.notice;renderUI();}return;}if(navigation(state)&&(activeField(state)||navigation(state)!.mode==='global')){navigation(state)!.notice=result.ok?COPY.saved:result.error??COPY.saveFailed;if(mode==='game'){hud();return;}}if(result.ok){announce(state,COPY.saved);if(mode!=='game'){modalError=COPY.saved;renderUI();}}else{modalError=result.error??COPY.saveFailed;if(mode==='game')announce(state,modalError);else renderUI();}}
let cellAdaptationDraft: CellAdaptation | undefined;
function openEditor(){cellAdaptationDraft=undefined;libraryEditing=null;vehicleEditing=null;vehicleLibraryBuild=false;const problem=reproductionProblem(state);if(problem){announce(state,problem);return;}if(currentPlanet()){openVehicleEditor('tank');return;}if(state.stage===4&&activeMachines(state)){openVehicleEditor('tank');return;}if(currentTribe()){const equipment=ui.querySelector<HTMLDetailsElement>('#tribe-equipment');if(equipment){equipment.closest<HTMLDetailsElement>('[data-hud-panel]')?.setAttribute('open','');equipment.open=true;equipment.querySelector<HTMLElement>('summary')?.focus();}else ui.querySelector<HTMLElement>('.tribe-selection')?.focus();return;}if(control()!=='body')return;if(!nearNest(state)){announce(state,COPY.returnForEvolution);return;}graphics.previewStage=state.stage;editingBody=true;selectedSpine=3;editorValueEdit=null;editorRangePointer=null;draft=fromGenome(state.player.genome);creatureEdit={draft:cloneGenome(state.player.genome),selection:null,undo:[],redo:[],before:null};const newParts=!!discoveryState(state)?.parts.some(p=>p.usedGeneration===null);skeletonMode=creatureAvailable()&&(draft.version===2||newParts);creaturePanel=newParts?'parts':'body';creatureView='build';selected=draft.parts[0]?.id??null;undo=[];redo=[];editorMessage='';category=activeCell(state)?.parts.find(p=>p.usedGeneration===null)?getAdaptation(activeCell(state)!.parts.find(p=>p.usedGeneration===null)!.part).category:'all';switchMode('editor');audio.play('click');}
function openVehicleEditor(carrier:Carrier){libraryEditing=null;vehicleEditing=null;vehicleLibraryBuild=false;const m=activeMachines(state);if(!m||state.stage!==4&&!currentPlanet())return;if(currentPlanet()&&!atPlanetBase(state)){announce(state,PLANET_COPY.nearBase);return;}if(carrier==='air'&&!m.airUnlocked){announce(state,MACHINE_COPY.locked);return;}graphics.previewStage=2;editingBody=false;editorValueEdit=null;editorRangePointer=null;draft=initialVehicle(carrier,currentPlanet()?'restoration':m.archetype);selected=draft.parts[0]?.id??null;undo=[];redo=[];editorMessage='';category='all';switchMode('editor');audio.play('click');}
function edit(mutator:(g:Blueprint)=>void,remember=true,valuesOnly=false){
 if(draft.kind==='organism'){if(remember)beginCreatureEdit(creatureEdit);mutator(draft);syncCreatureDraft();if(remember){finishCreatureEdit(creatureEdit);draft=fromGenome(creatureEdit.draft);}}
 else {if(remember){undo.push(cloneBlueprint(draft));if(undo.length>40)undo.shift();redo=[];}mutator(draft);}
 editorMessage='';if(valuesOnly)editorValuesDirty=true;else editor();
}
function editorInputChanged(){if(draft.kind==='organism')return !!editorValueEdit&&creatureEditChanged(creatureEdit);const before=editorValueEdit?.before;return !!before&&JSON.stringify(before)!==JSON.stringify(draft);}
function refreshEditorHistory(){const pending=editorInputChanged();const back=ui.querySelector<HTMLButtonElement>('[data-action="undo"]'),forward=ui.querySelector<HTMLButtonElement>('[data-action="redo"]');if(back)back.disabled=!historyUndo().length&&!pending;if(forward)forward.disabled=!historyRedo().length||pending;}
function finishEditorInput(cancel=false){const changed=editorInputChanged(),before=editorValueEdit?.before;editorValueEdit=null;if(draft.kind==='organism'){syncCreatureDraft();finishCreatureEdit(creatureEdit,cancel);draft=fromGenome(creatureEdit.draft);}else if(changed&&before){if(cancel)draft=before;else{undo.push(before);if(undo.length>40)undo.shift();redo=[];}}refreshEditorHistory();}
function applyEditorInput(input:EditorValueInput){
 if(mode!=='editor')return;
 if(input.dataset.creature){applyCreatureInput(input);return;}
 const genomeKey=input.dataset.genome,partKey=input.dataset.part,spineKey=input.dataset.spine;
 if(spineKey)editingBody=true;else if(partKey)editingBody=false;
 refreshEditorSelection();
 let mutate:((g:Blueprint)=>void)|undefined;
 if(genomeKey==='name'){const value=input.value;if(draft.name!==value)mutate=g=>{g.name=value;};}
 else if(genomeKey==='length'||genomeKey==='width'||genomeKey==='hue'||genomeKey==='pattern'){const value=Number(input.value);if(draft[genomeKey]!==value)mutate=g=>{g[genomeKey]=value;};}
 else if(draft.kind==='organism'&&(spineKey==='width'||spineKey==='height'||spineKey==='bend')){const value=Number(input.value),node=(draft.spine??neutralSpine())[selectedSpine];if(Number.isFinite(value)&&node[spineKey]!==value)mutate=g=>{if(g.kind==='organism'){g.spine??=neutralSpine();g.spine[selectedSpine][spineKey]=clamp(value,spineKey==='bend'?-.65:.5,spineKey==='bend'?.65:1.65);}};}
 else if(partKey){const part=draft.parts.find(p=>p.id===selected);if(!part)return;const id=part.id;if(partKey==='mirrored'){const value=(input as HTMLInputElement).checked;if(part.mirrored!==value)mutate=g=>{g.parts.find(p=>p.id===id)!.mirrored=value;};}else if(partKey==='axial'||partKey==='angle'||partKey==='scale'){const value=Number(input.value);if(part[partKey]!==value)mutate=g=>{g.parts.find(p=>p.id===id)![partKey]=value;};}}
 if(!mutate)return;
 if(editorValueEdit&&editorValueEdit.input!==input)finishEditorInput();
 if(!editorValueEdit){if(draft.kind==='organism')beginCreatureEdit(creatureEdit);editorValueEdit={input,before:draft.kind==='vehicle'?cloneBlueprint(draft):null};}
 edit(mutate,false,true);
}
function attachmentDefaults(g:Blueprint,kind:AdaptationId|VehiclePartId|SeaPartId){
 const axial=['jaw','filter','proboscis','eyes','antenna'].includes(kind)?.8:kind==='tail'||kind==='flagellum'?-.9:kind==='legs'?-.25:kind==='arms'?.45:0;
 const angle=['legs','arms','fins'].includes(kind)?1.25:0;
 const candidates=[{axial,angle},{axial:clamp(axial-.3,-1,1),angle},{axial:clamp(axial+.3,-1,1),angle},{axial,angle:angle+.8},{axial,angle:angle-.8}];
 const score=(c:{axial:number;angle:number})=>g.parts.length?Math.min(...g.parts.map(p=>Math.abs(p.axial-c.axial)*2+Math.abs(Math.sin((p.angle-c.angle)/2)))):1;
 return candidates.reduce((best,c)=>score(c)>score(best)+.05?c:best);
}
function focusSpecimen(id:string){
 const target=foreignSpecimenTargets(state).find(item=>item.life.id===id);
 if(!target||state.space?.leg)return;
 spaceSelected=id;
 wayfinder.select('specimen-'+target.life.taxonKey);
 audio.play('select');
 updateHud();
}
function action(a:string){if(mode==='passage'){if(a==='skip-passage')endPassage();return;}planning.tempo.stop();if(mode==='editor'){finishEditorInput();finishCreatureGesture();}audio.start();const [command,...rest]=a.split(':');const arg=rest.join(':');
 if(command==='album'&&mode==='menu'||command==='lens'&&mode==='game'){
  if(fieldCamera.start(state,mode,graphics)){
   switchMode(command==='album'?'album':'lens');
   if(command==='lens')canvas.focus({preventScroll:true});
  }
  return;
 }
 if((mode==='album'||mode==='lens')&&command==='photo'){
  if(fieldCamera.saving)return;
  if(arg==='exit')switchMode(fieldCamera.origin);
  else if(arg==='album')switchMode('album');
  else if(arg==='back'){
   const page=fieldCamera.back();
   if(page==='stay')void fieldCamera.act(ui,canvas,'refresh');
   else switchMode(page);
  }else void fieldCamera.act(ui,canvas,arg);
  return;
 }
 if(command==='plan'&&mode==='game'){
  const team=roster(state);
  if(!team&&(arg||!planningCity(state)))return;
  if(!arg){
   planning.toggle();simulationClock.reset();keys.clear();interactionInput.clear();
   audio.play('select');
  }else if(team&&planning.active){
   if(arg==='work'){
    const result=dispatchIdle(state);
    if(result.assigned.length){buildChoice=null;graphics.commandSelection=result.assigned.map(id=>({kind:team.kind,id}));}
    commandResult(result);
   }else if(arg==='trim')commandResult(trimOrders(state,graphics.commandSelection.map(u=>u.id)));
   else if(arg==='shape'){planning.rotate();audio.play('select');}
  }
  canvas.focus({preventScroll:true});updateHud();return;
 }
 if(command==='reef-gift'&&mode==='game'&&!challenge.run&&state.stage===1){
  const site=wayfinder.visible?.ration;
  if((hudLayout.cellGuideEnabled||wayfinder.explicit)&&site!==undefined&&arg===String(site)&&offerReefRation(state,site)){
    wayfinder.release();audio.play('select');canvas.focus({preventScroll:true});
  }
  updateHud();return;
 }
 if(command==='restore'&&mode==='game'&&currentPlanet()&&!challenge.run&&!planetMap){
  // Re-check the current quote on release. A moving animal or the climate
  // may have changed between the pointer press and the click.
  if(wayfinder.visible?.restoration?.action===arg && restorationGoal(state)?.restoration.action===arg){
    wayfinder.release();action(arg);
  }
  return;
 }
 if (command==='route-next' && mode==='game' && !challenge.run) {
  wayfinder.cycle(arg==='previous'||keys.has('ShiftLeft')||keys.has('ShiftRight'));
  const destination=wayfinder.visible;
  if(inSpace(state)&&destination?.specimen)spaceSelected=destination.specimen;
  if(currentPlanet()&&destination?.id.startsWith('biome-'))graphics.planetFocus=Number(destination.id.slice(-1));
  canvas.focus({preventScroll:true});audio.play('select');updateHud();return;
 }
 if (command==='currents' && mode==='game') {
  if(arg==='trace')challenge.toggleReplay();
  else if(arg==='face') {
   const yaw=challenge.face(state);
   if(yaw!==undefined)graphics.yaw=yaw;
  } else {
   if(!challenge.open&&!currentTrack(state))return;
   challenge.toggle(state,arg==='retry');
   if(state.stage===1&&challenge.run)graphics.pitch=.65;
   alignWaterView();
   if(challenge.run){foraging.clear();planetMap=false;}
   audio.play('select');
  }
  canvas.focus({preventScroll:true});updateHud();return;
 }
 if (command==='theme' && mode==='menu') {
  if (settings.muted || !settings.master || !settings.ambience) { openModal('pause'); return; }
  titleMusic=!titleMusic && audio.start(); syncSound(); updateThemeButton(); return;
 }
 const nav=navigation(state);
 if(command==='squad'&&mode==='game'){useSquad(arg,keys.has('ShiftLeft')||keys.has('ShiftRight'));return;}
 if(command==='space-continue'&&mode==='won'&&currentPlanet()){currentPlanet()!.sandbox=true;wayfinder.select('shipyard');switchMode('game');ui.querySelector<HTMLDetailsElement>('#space-dock')?.setAttribute('open','');return;}
 if(mode==='game'&&currentPlanet()&&state.space&&!inSpace(state)&&(command==='ship-return'||command==='ship-dock')){
  const dock=ui.querySelector<HTMLDetailsElement>('#space-dock');
  if(!dock)return;
  wayfinder.select('shipyard');
  dock.open=command==='ship-dock';
  if(dock.open){
   const target=dock.querySelector<HTMLElement>('[data-action="ship-confirm"],[data-action="space-launch"]')??dock.querySelector<HTMLElement>('[data-action="ship-open"]');
   target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'});
  }else canvas.focus({preventScroll:true});
  refreshDestinations();return;
 }
 if(command==='ship-open'&&['menu','pause','game'].includes(mode)){shipReturn=mode as 'menu'|'pause'|'game';shipStudio=new ShipStudio(localStore,mode==='game'&&state.stage===5&&!inSpace(state)&&!state.space?.ship);switchMode('ships');return;}
 if(command==='ship'&&mode==='ships'&&shipStudio){
  if(arg.startsWith('camera-')||arg.startsWith('zoom-')){const p=shipPreview;if(p){if(arg==='camera-left')p.yaw-=.35;if(arg==='camera-right')p.yaw+=.35;if(arg==='camera-up')p.pitch=clamp(p.pitch+.15,-.1,1.1);if(arg==='camera-down')p.pitch=clamp(p.pitch-.15,-.1,1.1);if(arg==='zoom-in')p.zoom=clamp(p.zoom-1,8,25);if(arg==='zoom-out')p.zoom=clamp(p.zoom+1,8,25);}return;}
  const result=shipStudio.act(arg);if(result==='close'){switchMode(shipReturn);return;}if(result&&typeof result==='object'){shipOffer={state,creation:result.build};switchMode('game');ui.querySelector<HTMLDetailsElement>('#space-dock')?.setAttribute('open','');return;}if(!shipStudio.draft){shipPreview?.dispose();shipPreview=null;}shipsUI();return;
 }
 if(command==='ship-cancel'&&mode==='game'){shipOffer=null;updateHud();return;}
 if(command==='ship-confirm'&&mode==='game'&&shipOffer?.state===state){
  try{const selected=shipOffer.creation,current=readShipLibrary(localStore).entries.find(c=>c.id===selected.id);if(JSON.stringify(current)!==JSON.stringify(selected))throw new Error('Návrh se mezitím změnil. Vyber jeho aktuální revizi.');if(buildShip(state,selected)){shipOffer=null;persistState();audio.play('build');}}catch(e){if(state.space)state.space.notice=(e as Error).message;}updateHud();return;
 }
 if(command==='space-event'&&mode==='game'){
  const [kind,planetId,revision]=arg.split('|');
  if(kind==='resume'&&/^\d+$/.test(revision)&&resumeColony(state,planetId,Number(revision))){persistState();audio.play('success');}
  updateHud();return;
 }
 if(command==='space-war'&&mode==='game'){
  const [kind,empireId,revision]=arg.split('|');
  if(['declare','peace','invasion','defense'].includes(kind)&&['resin','roots','basalt'].includes(empireId)&&/^\d+$/.test(revision)&&applyWarOrder(state,kind as WarOrder,empireId as EmpireId,Number(revision))){persistState();audio.play(kind==='peace'?'success':'warning');}
  updateHud();return;
 }
 if(command==='space-pirate'&&mode==='game'){if(/^\d+$/.test(arg)&&investigatePirates(state,Number(arg))){persistState();audio.play('warning');}updateHud();return;}
 if(command==='space-pulse'&&mode==='game'){if(fireSpacePulse(state)){persistState();audio.play('pulse');}updateHud();return;}
 if(command==='space-rescue'&&mode==='game'){if(rescueShip(state)){persistState();audio.play('success');}updateHud();return;}
 if(command==='space-expansion'&&mode==='game'){
  const [kind,empireId,revision]=arg.split('|');
  if(['alliance','territory'].includes(kind)&&['resin','roots','basalt'].includes(empireId)&&/^\d+$/.test(revision)&&applyExpansionOrder(state,kind as ExpansionKind,empireId as EmpireId,Number(revision))){persistState();audio.play(kind==='alliance'?'bond':'build');}
  updateHud();return;
 }
 if(command==='space-equipment'&&mode==='game'){
  const [equipment,revision]=arg.split('|');
  if(EQUIPMENT_IDS.includes(equipment as ShipEquipment)&&/^\d+$/.test(revision)&&buyShipEquipment(state,equipment as ShipEquipment,Number(revision))){persistState();audio.play('part');}
  updateHud();return;
 }
 if(command==='space-empire'&&mode==='game'){
  const [kind,empireId,revision]=arg.split('|');
  if(['contact','accept','accept-survey','complete','treaty'].includes(kind)&&['resin','roots','basalt'].includes(empireId)&&/^\d+$/.test(revision)){
   if(applyEmpireOrder(state,{kind,empireId} as EmpireOrder,Number(revision))){persistState();audio.play(kind==='treaty'?'bond':'success');}
  }updateHud();return;
 }
 if(command==='space-economy'&&mode==='game'){
  const [kind,revision,...origin]=arg.split('|');
  const order:EconomyOrder=kind==='sell'?{kind:'sell',originPlanetId:origin.join('|')}:{kind:kind as Exclude<EconomyOrder['kind'],'sell'>};
  if(applyEconomyOrder(state,order,Number(revision))){persistState();audio.play(kind==='found'?'build':'command');}updateHud();return;
 }
 if(command==='space-climate'&&mode==='game'){if(setClimateTool(state,arg as ClimateTool)){persistState();audio.play(arg==='off'?'click':'tend');}updateHud();return;}
 if(command==='site'&&mode==='game'&&inSpace(state)&&!challenge.run){
  refreshDestinations();
  const offer=wayfinder.visible?.site;
  if(!offer||offer.action!==arg)return;
  wayfinder.release();
  if(arg==='society-panel'){
   const panel=ui.querySelector<HTMLDetailsElement>('#space-discoveries');
   if(panel){
    panel.open=true;
    const target=panel.querySelector<HTMLElement>('section:last-child');
    target?.scrollIntoView({block:'nearest'});
    target?.querySelector('button')?.focus({preventScroll:true});
   }
  }else action(offer.action);
  return;
 }
 if(command==='space-core'&&mode==='game'){
  const [kind,revision]=arg.split('|');
  if(/^\d+$/.test(revision)&&['contact','diplomacy','challenge','encounter','root'].includes(kind)&&applyCoreOrder(state,kind as CoreOrder,Number(revision))){persistState();audio.play(kind==='challenge'?'warning':kind==='root'?'success':'signal');}updateHud();return;
 }
 if(command==='space-discovery'&&mode==='game'){
  const [kind,revision,relicId]=arg.split('|');
  if(/^\d+$/.test(revision)&&(['contact','share','accept-patronage','accept-ecology','support'].includes(kind)||kind==='relic'&&['passage','memory'].includes(relicId))){
   const order:DiscoveryOrder=kind==='relic'?{kind,relicId:relicId as 'passage'|'memory'}:{kind:kind as Exclude<DiscoveryOrder['kind'],'relic'>};
   if(applyDiscoveryOrder(state,order,Number(revision))){persistState();audio.play(kind==='relic'?'discover':'signal');}
  }updateHud();return;
 }
 if(command==='space-wormhole'&&mode==='game'){
  if(/^\d+$/.test(arg)&&enterWormhole(state,Number(arg))){persistState();spaceSelected=null;audio.play('jump');switchMode('game');}else updateHud();return;
 }
 if((command==='star-route'||command==='star-suggest')&&mode==='game'&&inSpace(state)){
  plotCourse(state,arg);updateHud();
  const select=ui.querySelector<HTMLSelectElement>('#space-target');
  if(select)select.value=String(plottedCourse(state)?.target??'');
  ui.querySelector('.space-star-list')?.scrollTo(0,0);
  return;
 }
 if(command==='star-go'&&mode==='game'&&inSpace(state)){
  const next=plottedCourse(state)?.next;
  if(next&&!next.reason&&next.id===arg){
   action(next.passage?'space-wormhole:'+state.space!.discoveries!.nextAction:'space-jump:'+arg);
  }else updateHud();
  return;
 }
 if(command==='space-jump'&&mode==='game'){
  if(jumpToSystem(state,arg)){persistState();spaceSelected=null;audio.play('jump');switchMode('game');}else updateHud();return;
 }
 if(command==='space-focus'&&mode==='game'&&inSpace(state)){
  focusSpecimen(arg);canvas.focus({preventScroll:true});return;
 }
 if(['space-scan','space-collect','space-release'].includes(command)&&mode==='game'){
  const tool=command.slice(6) as 'scan'|'collect'|'release';if(useSpecimenTool(state,tool,arg,spaceBand)){if(tool==='collect'){spaceSelected=null;wayfinder.select();}else{
   spaceSelected=arg;
   if(tool==='release')wayfinder.select('specimen-'+foreignSpecimenTargets(state).find(t=>t.life.id===arg)!.life.taxonKey);
  }persistState();audio.play(tool==='scan'?'pulse':tool==='collect'?'discover':'tend');}updateHud();return;
 }
 if(command.startsWith('space-')&&mode==='game'){
  const firstLaunch=command==='space-launch'&&state.space?.log.length===0;
  const changed=command==='space-launch'?launchShip(state):command==='space-up'?changeSpaceScale(state,'up'):command==='space-down'?changeSpaceScale(state,'down'):false;
  if(changed){
   spaceSelected=null;persistState();graphics.yaw=0;graphics.pitch=.5;graphics.zoom=25;
   if(firstLaunch)beginPassage('launch');
   else{audio.play(!inSpace(state)?'land':command==='space-launch'?'boost':'jump');switchMode('game');}
  }else updateHud();return;
 }
 if(inSpace(state)&&mode==='game'&&!['pause','saves','save','export','close','menu','help','journal','load','delete'].includes(command))return;
 if(command==='vehicle-open'&&['menu','pause','game'].includes(mode)){if(mode==='menu'||mode==='game')returnMode=mode;modalError='';switchMode('vehicles');return;}
 if(command.startsWith('vehicle-')&&mode==='vehicles'){vehicleAction(command,arg);return;}
 if(command==='building-open'&&['menu','pause','game'].includes(mode)){openBuildings(arg||undefined);return;}
 if(command==='building'&&mode==='buildings'&&buildingStudio){
  if(arg.startsWith('camera-')||arg.startsWith('zoom-')){const p=buildingPreview;if(p){if(arg==='camera-left')p.yaw-=.35;if(arg==='camera-right')p.yaw+=.35;if(arg==='camera-up')p.pitch=clamp(p.pitch+.15,-.1,1.1);if(arg==='camera-down')p.pitch=clamp(p.pitch-.15,-.1,1.1);if(arg==='zoom-in')p.zoom=clamp(p.zoom-1,8,23);if(arg==='zoom-out')p.zoom=clamp(p.zoom+1,8,23);if(arg==='camera-reset'){p.yaw=.65;p.pitch=.28;p.zoom=14;}}return;}
  const result=buildingStudio.act(arg);
  if(result==='close'){switchMode(buildingReturn);return;}
  if(result&&typeof result==='object'){chooseCityAppearance(state,result.use,buildingTarget);switchMode('game');ui.querySelector<HTMLButtonElement>('.city-confirm:not([hidden]) button:not([disabled])')?.focus();return;}
  if(!buildingStudio.edit){buildingPreview?.dispose();buildingPreview=null;}
  buildingsUI();return;
 }
 if(command==='commerce'&&mode==='game'&&state.commerce){
  if(arg.startsWith('camera-')){if(arg==='camera-left')graphics.yaw-=.3;if(arg==='camera-right')graphics.yaw+=.3;if(arg==='camera-in')graphics.zoom=clamp(graphics.zoom-3,13,45);if(arg==='camera-out')graphics.zoom=clamp(graphics.zoom+3,13,45);return;}
  const was=inCommerce(state),changed=commerceAction(state,arg);if(changed){resetTradeOffer();persistState();audio.play('discover');}
  if(was!==inCommerce(state)){graphics.yaw=0;graphics.pitch=.65;graphics.zoom=25;switchMode('game');}else updateHud();
  (document.querySelector<HTMLElement>('.commerce-confirm button')??document.querySelector<HTMLElement>('#commerce-heading')??document.querySelector<HTMLElement>('.commerce-contract h3'))?.focus({preventScroll:inCommerce(state)});return;
 }
 if(inCommerce(state)&&mode==='game'&&!['atlas','atlas-close','atlas-select','atlas-pan','atlas-zoom','atlas-center','pause','saves','save','export','close','menu','help'].includes(command))return;
 if(command==='sea'&&mode==='game'&&state.maritime){
  if(arg.startsWith('camera-')){if(arg==='camera-left')graphics.yaw-=.3;if(arg==='camera-right')graphics.yaw+=.3;if(arg==='camera-in')graphics.zoom=clamp(graphics.zoom-3,13,45);if(arg==='camera-out')graphics.zoom=clamp(graphics.zoom+3,13,45);return;}
  const wasAtSea=atSea(state),changed=seaAction(state,arg);if(changed)persistState();
  if(wasAtSea!==atSea(state)){graphics.yaw=0;graphics.pitch=.65;graphics.zoom=25;switchMode('game');}
  else if(nav?.mode==='global'){const panel=document.getElementById('sea-panel');if(panel)syncMarkup(panel,seaPanel(state));}
  else updateHud();
  (arg.startsWith('offer-')?document.querySelector<HTMLElement>('.sea-confirm button'):document.querySelector<HTMLElement>('#sea-heading'))?.focus({preventScroll:true});return;
 }
 if(atSea(state)&&mode==='game'&&!['atlas','atlas-close','atlas-select','atlas-pan','atlas-zoom','atlas-center','pause','saves','save','export','close','menu','help'].includes(command))return;
 if(command==='atlas'&&mode==='game'&&nav){resetTradeOffer();resetCommerceOffer();resetConversionOffer();openAtlas(state);switchMode('game');return;}
 if(command.startsWith('atlas-')&&mode==='game'&&nav?.mode==='global'){
  resetSeaOffer();
  if(command==='atlas-close'){nav.mode='local';switchMode('game');return;}
  if(command==='atlas-select'){if(state.cities)state.cities.selectedId=null;const id=Number(arg);if(Number.isInteger(id)&&id>=0&&id<2592){nav.selectedCell=id;const c=planetAtlas(state.homePlanet!)!.cells[id];nav.camera.x=(c.longitude+180)*2;nav.camera.y=(90-c.latitude)*2;}}
  if(command==='atlas-pan'){nav.camera.x=clamp(nav.camera.x+(arg==='left'?-40:arg==='right'?40:0)/nav.camera.zoom,0,720);nav.camera.y=clamp(nav.camera.y+(arg==='up'?-40:arg==='down'?40:0)/nav.camera.zoom,0,360);}
  if(command==='atlas-zoom')nav.camera.zoom=clamp(nav.camera.zoom*(arg==='in'?1.5:1/1.5),1,8);
  if(command==='atlas-center'){const geo=locationGeography(state)!;nav.camera.x=(geo.anchor.longitude+180)*2;nav.camera.y=(90-geo.anchor.latitude)*2;nav.selectedCell=geo.cell.id;}
  nav.camera=constrainAtlasCamera(nav.camera);
  hud();return;
 }
 if(mode==='game'&&(command==='field-camera'||command==='city-camera'||command==='city-tower-camera'||command==='military'&&arg==='camera'))fieldGraphics.previewFocus=false;
 if(command==='city-tower-camera'&&mode==='game'&&cityAt(state)?.economy?.buildings.some(b=>b.kind==='tower'&&b.id===Number(arg))){fieldGraphics.towerView=Number(arg);fieldGraphics.cityView=false;fieldGraphics.warView=false;keys.clear();return;}
 if((command==='city-camera'||command==='field-camera')&&mode==='game'&&activeField(state)){fieldGraphics.towerView=null;fieldGraphics.warView=false;fieldGraphics.cityView=command==='city-camera';keys.clear();return;}
 if(command==='military'&&mode==='game'&&activeField(state)&&nav?.mode==='local'){if(arg==='camera'){fieldGraphics.towerView=null;fieldGraphics.warView=true;fieldGraphics.cityView=false;}else if(arg.startsWith('deploy,')){const c=cityAt(state);if(c)deployMachine(state,c,Number(arg.split(',')[1]));}else militaryOrder(state,arg as import('./game/military').Deployment['order']);updateHud();return;}
 if(command==='conversion'&&mode==='game'&&activeField(state)&&nav?.mode==='local'){const changed=conversionAction(state,arg);wayfinder.select('pilgrimage');if(changed){audio.play('evolve');persistState();}updateHud();const focus=arg==='offer'?document.querySelector<HTMLElement>('.conversion-confirm button'):document.querySelector<HTMLElement>('#conversion-panel h3');focus?.focus({preventScroll:true});return;}
 if(command==='trade'&&mode==='game'&&activeField(state)&&nav?.mode==='local'){const paid=tradeAction(state,arg);if(paid){audio.play('evolve');persistState();}updateHud();if(arg==='offer')document.querySelector<HTMLButtonElement>('.trade-confirm button')?.focus({preventScroll:true});else (paid?document.querySelector<HTMLElement>('#trade-panel h3'):document.querySelector<HTMLElement>('#trade-panel button[data-action="trade:offer"]:not([disabled])')??document.querySelector<HTMLElement>('#trade-panel h3'))?.focus({preventScroll:true});return;}
 if(command==='city-layout'&&mode==='game'&&planning.active&&planningCity(state)){
  cityEconomyAction(state,'layout,'+arg);updateHud();action('city-jump:build');refreshDestinations();return;
 }
 if(command==='city-jump'&&mode==='game'){
  const panel=ui.querySelector<HTMLDetailsElement>('.city-panel');
  if(panel)panel.open=true;
  if(arg==='name'){
   const name=ui.querySelector<HTMLInputElement>('#city-name');
   if(name){
    name.closest('details')!.open=true;
    name.focus({preventScroll:true});
    name.scrollIntoView({block:'center'});
   }
   return;
  }
  if(arg==='rites'||arg==='reply'){wayfinder.select('pilgrimage');refreshDestinations();}
  if(arg==='trade'||arg==='military'){wayfinder.select('visit');refreshDestinations();}
  const targets:Record<string,string>={build:'.city-construction',military:'#military-panel',confirm:'#city-economy .city-confirm',
    rites:'#conversion-panel',reply:'.conversion-objection, .conversion-confirm, [data-action="conversion:offer"]',
    trade:ui.querySelector('#trade-price')?'#trade-price':'#trade-panel'};
  const target=ui.querySelector<HTMLElement>(targets[arg]??'#city-economy');
  if(target instanceof HTMLDetailsElement)target.open=true;
  if(target){
   const focus=target.matches('button,[tabindex]')?target:target.querySelector<HTMLElement>('summary,button:not(:disabled),[tabindex]');
   focus?.focus({preventScroll:true});
   target.scrollIntoView({block:'start'});
  }
  return;
 }
 if(command==='city-econ'&&mode==='game'&&activeField(state)&&nav?.mode==='local'){const paid=cityEconomyAction(state,arg);if(paid){audio.play('build');persistState();}updateHud();if(!['confirm','cancel'].includes(arg)&&document.querySelector('.city-confirm:not([hidden])')){
   const panel=ui.querySelector<HTMLDetailsElement>('.city-panel');
   if(panel)panel.open=true;
   document.querySelector<HTMLButtonElement>('.city-confirm button:not([disabled])')?.focus({preventScroll:true});
   document.querySelector('.city-confirm')?.scrollIntoView({block:'nearest'});
  }
  return;
 }
 if(command==='city-found'&&mode==='game'&&activeField(state)){
  const name=(document.getElementById('city-name') as HTMLInputElement|null)?.value??'';
  const firstCity=!state.cities?.entries.some(c=>c.founded.source==='player');
  if(foundCity(state,name)){
   persistState();
   if(firstCity)beginPassage('city');
   else{audio.play('evolve');switchMode('game');}
  }else updateHud();return;
 }
 if(command==='city-select'&&mode==='game'&&nav){resetSeaOffer();resetTradeOffer();resetCommerceOffer();resetConversionOffer();if(nav.mode!=='global')openAtlas(state);if(selectCity(state,arg))switchMode('game');return;}
 if(command==='city-enter'&&mode==='game'&&nav?.mode==='global'){if(enterCity(state,arg)){audio.play('evolve');feedSelection=null;graphics.yaw=0;graphics.pitch=.65;}switchMode('game');return;}
 if(command==='travel-enter'&&mode==='game'&&nav?.mode==='global'){if(enterField(state,nav.selectedCell)){audio.play('evolve');feedSelection=null;graphics.yaw=0;graphics.pitch=.65;}switchMode('game');return;}
 if(command==='travel-home'&&mode==='game'&&nav){resetTradeOffer();resetCommerceOffer();resetConversionOffer();const travelled=!!activeField(state);returnHome(state);if(travelled&&!activeField(state))returnNotice={state,time:state.world.time,text:nav.notice};fieldGraphics.dispose();feedSelection=null;switchMode('game');return;}
 if(command==='survey'&&mode==='game'&&activeField(state)){if(surveyField(state))audio.play('discover');updateHud();return;}
 if(mode==='game'&&(activeField(state)||nav?.mode==='global')&&!['pause','saves','save','export','close','menu','help'].includes(command))return;
 if(command.startsWith('culture-')&&mode==='culture'&&culturalEditor){const cmd=command.slice(8);if(cmd==='close'){switchMode('game');return;}if(cmd==='rotate'){graphics.editorYaw+=arg==='left'?-.5:.5;return;}if(cmd==='export'){try{downloadOutfit();}catch(error){culturalEditor.notice=(error as Error).message;}culturalUI();return;}const result=culturalEditor.act(cmd,arg);if(result==='saved'||result==='equipped'){const saved=persistState();if(!saved.ok)culturalEditor.notice=`${saved.error} Změny jsou zatím pouze v této relaci.`;audio.play(result==='equipped'?'evolve':'discover');}else if(result==='failed')audio.play('hurt');culturalUI();return;}
 if(command.startsWith('creature-')&&creatureAvailable()){creatureAction(command,arg);return;}
 if(command.startsWith('species-')&&mode==='game'&&activeCreatureStage(state)){
  if(command==='species-mode'){speciesCombat=!speciesCombat;pendingSpeciesAction=undefined;if(speciesCombat)state.creatureStage!.encounter=null;}
   else if(command==='species-clear')selectCreature(null);
  else if(command==='species-action'&&[...SOCIAL_ACTIONS,...COMBAT_ACTIONS].includes(arg as SpeciesAction))pendingSpeciesAction=arg as SpeciesAction;
  else if(command==='species-focus'){const nest=state.creatureStage!.nests.find(n=>n.species===arg&&n.discovered);if(nest){const id=nest.residents.find(id=>!state.creatureStage!.pack.includes(id)&&state.world.creatures.some(c=>c.id===id&&c.health>0));selectCreature(id===undefined?null:{kind:'creature',stage:2,id},id===undefined?`${worldSpecies(state.world,nest.species).name}: hnízdo nemá volného živého obyvatele. Předchozí cíl byl zrušen.`:'');}}
  else if(command==='species-remains'){if(inspectRemains(state,arg)){persistState();audio.play('discover');}}
  else if(command==='species-migrate'){if(startNestMigration(state,arg))persistState();}
  else if(command==='species-cancel-migration'){if(cancelNestMigration(state))persistState();}
  else if(command==='species-settle'){if(settleNestMigration(state)){makeCheckpoint(state);persistState();audio.play('evolve');}}
  else if(command==='species-gift')reconcileNest(state,arg);
  else if(command==='species-recruit')action('bond');
  else if(command==='species-dismiss')dismissPack(state,Number(arg));
  updateHud();return;
 }
 if(command.startsWith('library-')){libraryAction(command,arg);return;}
 if (command === 'cell-guide' && mode === 'game' && (activeCell(state) || state.stage===1 && !state.journey.legacy || activeCreatureStage(state))) {
  wayfinder.reset();
  hudLayout.toggleCellGuide();
  hud();
  canvas.focus({preventScroll:true});
  return;
 }
 if (command === 'clear-target' && mode === 'game' && cellOverlay) {
  foraging.clear();
  selectCreature(null);
  canvas.focus({preventScroll:true});
  return;
 }
 if(command==='new')startNew();else if(command==='random-seed'){const input=document.getElementById('seed') as HTMLInputElement;if(input)input.value=String(crypto.getRandomValues(new Uint32Array(1))[0]);}
 else if(command==='pause'||command==='journal'||command==='saves'||command==='help'||command==='library')openModal(command);
 else if(command==='close'){switchMode(returnMode);}
 else if(command==='menu'){if(state.tick>0)persistState();switchMode('menu');returnMode='menu';}
 else if(command==='editor'&&mode==='game')openEditor();
 else if(command==='cancel-editor'){if(vehicleEditing||vehicleLibraryBuild){vehicleEditing=null;vehicleLibraryBuild=false;switchMode('vehicles');}else if(libraryEditing){libraryEditing=null;switchMode('library');}else switchMode('game');}
 else if(command==='trial'&&mode==='editor'&&creatureView==='try'){if(arg==='reset'){creatureTrial.clear();creaturePreview();}else if(['idle','walk','jump','attack','communicate'].includes(arg))creatureTrial.request(arg as 'idle'|'walk'|'jump'|'attack'|'communicate');refreshCreatureTrialControls();}
 else if(command==='preview'&&['idle','move','feed'].includes(arg)){graphics.previewMode=arg as 'idle'|'move'|'feed';editor();}
 else if(command==='medium'&&mode==='editor'&&state.stage>0&&['1','2'].includes(arg)){graphics.previewStage=Number(arg) as 1|2;editor();}
 else if(command==='category'){category=arg as Category|VehicleCategory;editor();}
 else if(command==='select'){editingBody=false;selected=arg;creatureEdit.selection={kind:'part',partId:arg};editor();}
 else if(command==='add'&&skeletonMode&&creatureAvailable()){const count=draft.parts.length;addCreaturePart(arg as AdaptationId);if(draft.parts.length>count)audio.play('part');}
 else if(command==='add') {const kind=arg as AdaptationId|VehiclePartId|SeaPartId;const spec=editorAdaptation(kind);if(spec.stage>editorLimitStage()||!spec.eligible)return;edit(g=>{const placement=attachmentDefaults(g,kind),id=g.kind==='organism'?creatureIds(toGenome(g),'part'):`part-${state.player.generation}-${++partSerial}-${state.tick}`;if(g.kind==='vehicle'){if(g.carrier==='boat')g.parts.push({id,kind:kind as SeaPartId,...placement,scale:1,mirrored:false});else g.parts.push({id,kind:kind as VehiclePartId,...placement,scale:1,mirrored:false});}else g.parts.push({id,kind:kind as AdaptationId,...placement,scale:1,mirrored:['legs','fins'].includes(kind)});selected=id;editingBody=false;});audio.play('part');}
 else if(command==='remove'){edit(g=>{if(g.kind==='organism')g.parts=g.parts.filter(p=>p.id!==selected);else if(g.carrier==='boat')g.parts=g.parts.filter(p=>p.id!==selected);else g.parts=g.parts.filter(p=>p.id!==selected);selected=g.parts.at(-1)?.id??null;if(g.kind==='organism')creatureEdit.selection=selected?{kind:'part',partId:selected}:null;});}
 else if(command==='spine-select'&&mode==='editor'&&draft.kind==='organism'){selectedSpine=clamp(Math.round(Number(arg)),0,6);editingBody=true;editor();}
 else if(command==='spine-preset'&&mode==='editor'&&draft.kind==='organism'&&Object.hasOwn(BODY_PRESETS,arg)){editingBody=true;edit(g=>{if(g.kind==='organism'){const nodes=BODY_PRESETS[arg as keyof typeof BODY_PRESETS].nodes();if(nodes)g.spine=nodes;else delete g.spine;}});}
 else if(command==='undo'&&draft.kind==='organism'){undoCreatureEdit(creatureEdit);installCreatureDraft();editor();}
 else if(command==='redo'&&draft.kind==='organism'){redoCreatureEdit(creatureEdit);installCreatureDraft();if(draft.version===2)skeletonMode=creatureAvailable();editor();}
 else if(command==='undo'&&undo.length){redo.push(cloneBlueprint(draft));draft=undo.pop()!;selected=draft.parts.some(p=>p.id===selected)?selected:draft.parts.at(-1)?.id??null;editor();}
 else if(command==='redo'&&redo.length){undo.push(cloneBlueprint(draft));draft=redo.pop()!;editor();}
 else if(command==='confirm-editor'&&vehicleEditing&&draft.kind==='vehicle'){try{saveVehicleCreation(localStore,draft,vehicleEditing.description,vehicleEditing.original);vehicleEditing=null;modalError='Vozidlo uloženo do knihovny.';switchMode('vehicles');}catch(error){editorMessage=(error as Error).message;editor();}}
 else if(command==='confirm-editor'&&libraryEditing&&draft.kind==='organism'){try{saveCreation(localStore,toGenome(draft),libraryEditing.description,libraryEditing.original);libraryEditing=null;modalError='Tvor uložen do knihovny.';switchMode('library');}catch(error){editorMessage=(error as Error).message;editor();}}
 else if(command==='cell-adaptation'&&mode==='editor'&&draft.kind==='organism'&&canChooseCellAdaptation(state,toGenome(draft),arg as CellAdaptation)){cellAdaptationDraft=cellAdaptationDraft===arg?undefined:arg as CellAdaptation;editor();}
 else if(command==='confirm-editor'){if(draft.kind==='vehicle'){const result=draft.carrier==='boat'?{ok:buyBoat(state,seaCommand(state,navigation(state)!.selectedCell),draft),message:navigation(state)?.notice}:buildMachine(state,draft);if(result.ok){vehicleLibraryBuild=false;persistState();audio.play('build');switchMode('game');}else{audio.play('reject');editorMessage=result.message??MACHINE_COPY.badBlueprint;editor();}}else{const result=evolve(state,toGenome(draft),cellAdaptationDraft);if(result.ok){vehicleLibraryBuild=false;persistState();audio.play('evolve');switchMode('game');}else{audio.play('reject');editorMessage=result.errors.join(' ');editor();}}}
 else if(command.startsWith('tribe-')&&mode==='game'&&currentTribe()){
  const tribe=currentTribe()!,ids=selectedMembers();
  if(command==='tribe-animals'){chiefOpen=false;animalsOpen=true;updateHud();return;}
  if(command==='tribe-animals-close'){animalsOpen=false;updateHud();return;}
  if(command==='tribe-chief'){chiefOpen=true;animalsOpen=false;updateHud();return;}
  if(command==='tribe-chief-close'){chiefOpen=false;updateHud();return;}
  if(command==='tribe-culture'){openCulture();return;}
  if(command==='tribe-all')selectUnits(tribe.members.map(u=>({kind:'member',id:u.id})));
  else if(command==='tribe-select'){const id=Number(arg);if(tribe.members.some(u=>u.id===id))selectUnits([{kind:'member',id}],keys.has('ShiftLeft')||keys.has('ShiftRight'),true);}
  else if(command==='tribe-chief-elect')commandResult(electChief(state,ids));
  else if(command==='tribe-chief-council')commandResult(startChiefCouncil(state,ids,Number(arg)));
  else if(command==='tribe-chief-cancel')commandResult(cancelChiefCouncil(state));
  else if(command==='tribe-chief-focus'){const u=chiefMember(state);if(u){selectUnits([{kind:'member',id:u.id}]);graphics.focusCommand(u.pos);}}
  else if(command==='tribe-retreat')commandResult(issueTribeOrder(state,ids,'move',{kind:'point',pos:tribeHome(tribe)}));
  else if((command==='tribe-expedition-focus'||command==='tribe-expedition-alert')){const n=tribe.neighbours.find(n=>n.id===Number(arg));const u=n?.society?.members.find(u=>n.society?.expedition?.members.includes(u.id));if(u)graphics.focusCommand(u.pos);}
  else if(command==='tribe-intercept'||command==='tribe-parley'){const n=tribe.neighbours.find(n=>n.id===Number(arg));const u=n?.society?.members.find(u=>n.society?.expedition?.members.includes(u.id)&&u.health>0);if(u)commandResult(issueTribeOrder(state,ids,command==='tribe-intercept'?'attack':'socialize',{kind:'neighbour-unit',id:u.id}));}
  else if(command==='tribe-tame')commandResult(startDomestication(state,ids,Number(arg)));
  else if(command==='tribe-tame-cancel')commandResult(cancelDomestication(state));
  else if(command==='tribe-animal-focus'){const c=state.world.creatures.find(c=>c.id===Number(arg));if(c)graphics.focusCommand(c.pos);}
  else if(command==='tribe-animal-care')commandResult(assignAnimalCaretaker(state,Number(arg),ids));
  else if(command==='tribe-animal-rest')commandResult(orderDomesticAnimal(state,Number(arg),null));
  else if(command==='tribe-animal-gather')commandResult(orderDomesticAnimal(state,Number(rest[0]),Number(rest[1])));
  else if(command==='tribe-animal-release')commandResult(releaseDomesticAnimal(state,Number(arg)));
  else if(command==='tribe-home')graphics.focusCommand(tribeHome(tribe));
  else if((command==='tribe-focus'||command==='tribe-map')){const n=tribe.neighbours.find(n=>n.id===Number(arg));if(n)graphics.focusCommand(n.pos);}
  else if(command==='tribe-next'){if(continueToMachinesEra(state)){resetCommands();persistState();audio.stage(state.stage);beginPassage('machines');}else announce(state,TRIBE_COPY.notReady);}
  else if(command==='tribe-music')commandResult(startMusic(state,ids,Number(arg)));
  else if(command==='tribe-music-answer')commandResult(answerMusic(state,arg as Instrument));
  else if(command==='tribe-music-cancel')commandResult(cancelMusic(state));
  else if(command==='tribe-music-dismiss'){if(tribe.music&&!tribe.music.active)tribe.music.result=null;updateHud();}
  else if(command==='tribe-stop')commandResult(stopTribeUnits(state,ids));
  else if(command==='tribe-recruit')commandResult(recruitTribeMember(state));
  else if(command==='tribe-equip')commandResult(equipTribeUnits(state,ids,arg==='none'?null:arg as ToolId));
  else if(command==='tribe-ability')commandResult(useTribeAbility(state,ids));
  else if(command==='tribe-build'){closeCommandMenus(ui);buildChoice=arg==='shelter'?{kind:'shelter',tool:null}:{kind:'workshop',tool:arg as ToolId};updateHud();}
  else if(command==='tribe-socialize'||command==='tribe-attack')commandResult(issueTribeOrder(state,ids,command==='tribe-attack'?'attack':'socialize',{kind:'neighbour',id:Number(arg)},keys.has('ShiftLeft')||keys.has('ShiftRight')));
 }
 else if(command.startsWith('machine-')&&mode==='game'&&currentMachines()){
  const m=currentMachines()!,ids=selectedMachines(),append=keys.has('ShiftLeft')||keys.has('ShiftRight');
  if(command==='machine-editor'&&(arg==='tank'||arg==='air'))openVehicleEditor(arg);
  else if(command==='machine-next'){if(continueToPlanetEra(state)){resetCommands();persistState();audio.stage(state.stage);beginPassage('planet');}}
  else if(command==='machine-all')selectUnits(m.fleet.map(u=>({kind:'machine',id:u.id})));
  else if(command==='machine-select'){const id=Number(arg);if(m.fleet.some(u=>u.id===id))selectUnits([{kind:'machine',id}],append,true);}
  else if(command==='machine-home')graphics.focusCommand(machineHome(state));
  else if(command==='machine-focus'){const [kind,id]=arg.split(':'),target=kind==='region'?m.regions.find(r=>r.id===Number(id)):m.springs.find(p=>p.id===Number(id));if(target)graphics.focusCommand(target.pos);}
  else if(command==='machine-recover'&&machineEconomyStranded(state)){state=recoverGeneration(state);resetCommands();autoSaveTick=state.tick;persistState();switchMode('game');}
  else if(command==='machine-stop')commandResult(stopMachines(state,ids));
  else if(command==='machine-repair')commandResult(repairMachines(state,ids));
  else if(command==='machine-retire'&&ids.length===1)commandResult(retireMachine(state,ids[0]));
  else if(command==='machine-capture')commandResult(issueMachineOrder(state,ids,'gather',{kind:'spring',id:Number(arg)},append));
  else if(command==='machine-region')commandResult(issueMachineOrder(state,ids,m.archetype==='restoration'?'build':m.archetype==='predator'?'attack':'socialize',{kind:'region',id:Number(arg)},append));
 }
 else if(command.startsWith('planet-')&&mode==='game'&&currentPlanet()){
  if(command==='planet-map'){planetMap=!planetMap;updateHud();}
  else if(command==='planet-biome'){graphics.planetFocus=Number(arg);wayfinder.select('biome-'+arg);updateHud();}
  else if(command==='planet-vehicle')commandResult(selectPlanetVehicle(state,Number(arg)));
  else if(command==='planet-tool')commandResult(togglePlanetTool(state));
  else if(command==='planet-retire')commandResult(retirePlanetVehicle(state));
  else if(command==='planet-nursery')commandResult(preparePlanetNursery(state,arg));
  else if(command==='planet-editor'&&(arg==='tank'||arg==='air'))openVehicleEditor(arg);
  else if(command==='planet-sample'){const [kind,id]=arg.split(':');commandResult(samplePlanetLife(state,kind==='culture'||kind==='creature'?{kind,id:Number(id)}:undefined));}
  else if(command==='planet-introduce'){const [id,...key]=arg.split(':');commandResult(introducePlanetLife(state,Number(id),key.join(':')));}
  else if(command==='planet-remove')commandResult(removePlanetLife(state,Number(arg)));
 }
 else if(command==='save')save();
 else if(command==='load'){try{state=loadGame(arg);enableMobilization(state);enableSpace(state);enableExpedition(state);enableBiosphere(state);enableForeignEcology(state);enableSpaceEconomy(state);enableLineageHistory(state);enableSpaceEmpires(state);enableSpaceOutfit(state);enableSpaceExpansion(state);enableSpaceCombat(state);enableSpaceWars(state);enableSpaceEvents(state);enableSpaceDiscoveries(state);enableSpaceCore(state);enableNeighbourSocieties(state);resetCommands();autoSaveTick=state.tick;switchMode(state.deathReason?'death':(awaitingOrganismVictory(state)||awaitingPlanetVictory(state))?'won':'game');returnMode='game';}catch(e){modalError=(e as Error).message;renderUI();}}
 else if(command==='delete'){if(confirm(COPY.confirmDelete)){try{deleteGame(arg);modalError='';}catch(error){modalError=error instanceof Error?error.message:COPY.deleteFailed;}saves();}}
 else if(command==='export'||(command==='backup'&&mode==='saves')){
  try{
   const source=command==='backup'?loadGame(arg):state;
   const blob=new Blob([serializeGame(source)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=`lumavora-${source.seed}-gen${source.player.generation}${command==='backup'?'-'+source.id:''}.json`;
   try{a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
   if(command==='backup')return;
   modalError='';
  }catch(error){modalError=error instanceof Error?error.message:COPY.exportFailed;}
  renderUI();
 }
 else if(command==='recover'){state=recoverGeneration(state);resetCommands();autoSaveTick=state.tick;persistState();switchMode('game');}
 else if(command==='continue-era'||command==='found-tribe'){if(command==='continue-era'?continueToTribeEra(state):foundTribeFromPreview(state)){resetCommands();graphics.zoom=40;feedSelection=null;persistState();audio.stage(state.stage);returnMode='game';beginPassage('tribe');}}
 else if(command==='return-coast'){if(returnToCoast(state)){resetCommands();graphics.zoom=25;feedSelection=null;persistState();audio.stage(state.stage);returnMode='game';switchMode('game');}}
 else if(command==='sandbox'){if(currentPlanet())currentPlanet()!.sandbox=true;state.campaign.sandbox=true;persistState();switchMode('game');}
 else if(command==='gate'&&mode==='game'&&control()==='body'){
  const previous=state.stage;
  if(tryTransition(state)){
   persistState();audio.stage(state.stage);
   if(previous!==state.stage){
    resetCommands();
    feedSelection=null;
    beginPassage(previous===0?'current':'surf');
   }else{audio.play('evolve');switchMode(state.campaign.won?'won':'game');}
  }else if(state.stage!==previous)switchMode('game');
 }
 else if(['feed','bond','tend','pulse','offer','jump','communicate'].includes(command)&&mode==='game'&&control()==='body'){if((command==='jump'||command==='communicate')&&!creatureLand()&&!(command==='communicate'&&activeCreatureStage(state)))return;if(command==='communicate'&&activeCreatureStage(state)){speciesCombat=false;pendingSpeciesAction=undefined;updateHud();}const code={feed:'Space',bond:'KeyR',tend:'KeyT',pulse:'KeyX',offer:'KeyE',jump:'KeyQ',communicate:'KeyV'}[command as 'feed'|'bond'|'tend'|'pulse'|'offer'|'jump'|'communicate'];interactionInput.keyDown(code);interactionInput.keyUp(code);}
}
ui.addEventListener('pointerdown',e=>{const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-action="feed"]');if(e.button===0&&mode==='game'&&button&&!button.disabled&&reefBodyEnabled(state)&&has(state.player.genome,'filter'))pointerPump=true;});
addEventListener('pointerdown',()=>planning.tempo.stop(),true);
addEventListener('pointerup',e=>planning.tempo.stop(e.pointerId),true);
addEventListener('pointercancel',e=>planning.tempo.stop(e.pointerId),true);
ui.addEventListener('lostpointercapture',e=>planning.tempo.stop(e.pointerId));
document.addEventListener('visibilitychange',()=>planning.tempo.stop());
ui.addEventListener('pointerdown',event=>{
 if(mode==='game'&&control()==='command')closeCommandMenus(ui,false,event.target);
 if(mode==='game'&&event.button===0&&!planning.active&&(event.target as Element).closest('.plan-speed')){
  event.preventDefault();
  ui.setPointerCapture(event.pointerId);
  planning.tempo.begin(state,event.pointerId);
  canvas.focus({preventScroll:true});
  return;
 }
 if(mode==='game'&&!challenge.run&&event.button===0&&(event.target as Element).closest('[data-route-hold]')){
  event.preventDefault();
  wayfinder.begin(state);
  canvas.focus({preventScroll:true});
  return;
 }
 uiPointerHeld=true;
});
addEventListener('pointerup',()=>{pointerPump=false;uiPointerHeld=false;if(!keys.has('KeyK'))wayfinder.release();});addEventListener('pointercancel',()=>{pointerPump=false;uiPointerHeld=false;if(!keys.has('KeyK'))wayfinder.release();});
ui.addEventListener('click',e=>{const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]');if(button&&!button.disabled&&!(e.detail>1&&button.classList.contains('path-offer')))action(button.dataset.action!);});
ui.addEventListener('change',async e=>{const input=e.target as HTMLInputElement|HTMLSelectElement;
 if(input.dataset.interfaceSetting==='text-size'){hudLayout.setTextScale(Number(input.value));hudLayout.apply(ui);return;}
 if(input.id==='space-habitat-band'&&mode==='game'&&inSpace(state)){const band=Number(input.value);if([1,2,3].includes(band))spaceBand=band as HabitatBand;updateHud();return;}
 if(input.id==='space-target'&&mode==='game'&&inSpace(state)){action('star-route:'+input.value);return;}
 if(input.id==='space-specimen'&&mode==='game'&&inSpace(state)){focusSpecimen(input.value);return;}
 if(input.id==='import-outfit'&&mode==='culture'&&culturalEditor){const file=(input as HTMLInputElement).files?.[0];if(!file)return;const session=culturalEditor,result=await session.importFile(file,()=>mode==='culture'&&culturalEditor===session);if(result==='stale')return;if(result==='saved'){const saved=persistState();if(!saved.ok)session.notice=`${saved.error} Změny jsou zatím pouze v této relaci.`;audio.play('discover');}culturalUI();return;}
 if(input.dataset.building&&mode==='buildings'&&buildingStudio){buildingStudio.input(input.dataset.building,input.value);buildingsUI();return;}
 if(input.dataset.ship&&mode==='ships'&&shipStudio){shipStudio.input(input.dataset.ship,input.value);shipsUI();return;}
 if(input.id==='import-ship'&&mode==='ships'&&shipStudio){const studio=shipStudio,file=(input as HTMLInputElement).files?.[0],serial=++shipImportSerial;if(file){try{const text=await studio.import(file);if(mode==='ships'&&shipStudio===studio&&serial===shipImportSerial){studio.importText(text);shipsUI();}}catch(e){if(mode==='ships'&&shipStudio===studio&&serial===shipImportSerial){studio.notice=(e as Error).message;shipsUI();}}}return;}
 if(input.id==='import-building'&&buildingStudio){const studio=buildingStudio,file=(input as HTMLInputElement).files?.[0];if(file){await studio.import(file);if(mode==='buildings'&&buildingStudio===studio)buildingsUI();}return;}
 if(input.id==='vehicle-description'&&vehicleEditing){vehicleEditing.description=input.value;return;}
 if(input.id==='import-vehicle'&&mode==='vehicles'){const file=(input as HTMLInputElement).files?.[0];if(!file)return;const serial=++vehicleImportSerial;try{if(file.size>VEHICLE_FILE_LIMIT)throw new Error('Soubor vozidla je příliš velký (maximum 128 KiB).');const text=await file.text();if(mode!=='vehicles'||serial!==vehicleImportSerial)return;const result=importVehicleCreation(localStore,text);modalError=result.duplicate?'Toto vozidlo už v knihovně je.':'Vozidlo importováno.';}catch(error){if(mode!=='vehicles'||serial!==vehicleImportSerial)return;modalError=(error as Error).message;}if(mode==='vehicles')vehicles();return;}
 if(input.id==='library-description'&&libraryEditing){libraryEditing.description=input.value;return;}
 if(input.id==='import-creature'){const file=(input as HTMLInputElement).files?.[0];if(!file)return;try{if(file.size>CREATURE_FILE_LIMIT)throw new Error('Soubor tvora je příliš velký (maximum 128 KiB).');const result=importCreation(localStore,await file.text());modalError=result.duplicate?'Tento tvor už v knihovně je.':'Tvor importován.';}catch(error){modalError=(error as Error).message;}if(mode==='library')library();return;}
 if(input.id==='atlas-cell'){
  if(input.value&&input.validity.valid)action('atlas-select:'+input.value);
  else if(navigation(state))input.value=String(navigation(state)!.selectedCell);
  return;
 }
 if(input.id==='import-save'&&mode==='saves'){const file=(input as HTMLInputElement).files?.[0];if(!file)return;const serial=++saveImportSerial,session=state;const current=()=>mode==='saves'&&serial===saveImportSerial&&state===session;try{if(file.size>8*1024*1024)throw new Error(COPY.importTooLarge);const text=await file.text();if(!current())return;const imported=parseGame(text);enableMobilization(imported);enableSpace(imported);enableExpedition(imported);enableBiosphere(imported);enableForeignEcology(imported);enableSpaceEconomy(imported);enableLineageHistory(imported);enableSpaceEmpires(imported);enableSpaceOutfit(imported);enableSpaceExpansion(imported);enableSpaceCombat(imported);enableSpaceWars(imported);enableSpaceEvents(imported);enableSpaceDiscoveries(imported);enableSpaceCore(imported);enableNeighbourSocieties(imported);imported.id=`line-${imported.seed}-${Date.now()}`;if(imported.checkpoint){const checkpoint=JSON.parse(imported.checkpoint);checkpoint.id=imported.id;imported.checkpoint=JSON.stringify(checkpoint);}const result=saveGame(imported);if(!result.ok)throw new Error(result.error===SAVE_ERRORS.writeFailed?COPY.importStorageFull:result.error);state=imported;resetCommands();autoSaveTick=state.tick;returnMode='game';switchMode(state.deathReason?'death':(awaitingOrganismVictory(state)||awaitingPlanetVictory(state))?'won':'game');}catch(error){if(!current())return;modalError=(error as Error).message;saves();}return;}
 if(input.dataset.setting){const key=input.dataset.setting as keyof Settings;const value=input.type==='checkbox'?(input as HTMLInputElement).checked:key==='quality'?input.value:Number(input.value);settings={...settings,[key]:value};try{localStore.setItem('lumavora:settings',JSON.stringify(settings));}catch{}if(key==='reefAssist'&&state.stage===1&&!challenge.run){graphics.pitch=.55;alignWaterView();}
 audio.update(settings);graphics.setQuality(settings);syncDisplayPreferences();return;}
 if(mode==='editor'&&(input.dataset.genome||input.dataset.part||input.dataset.spine||input.dataset.creature)){applyEditorInput(input);if(input.type!=='range'&&input.type!=='number')finishEditorInput();}
});
// Keep fields alive through native blur/change and group one drag or focused keyboard edit into one undo.
ui.addEventListener('pointerdown',e=>{const input=e.target as HTMLInputElement;if(mode==='editor'&&input.type==='range'&&(input.dataset.genome||input.dataset.part||input.dataset.spine||input.dataset.creature)){finishEditorInput();editorRangePointer=input;}});
ui.addEventListener('input',e=>{const input=e.target as HTMLInputElement;if(input.id==='culture-name'&&culturalEditor){culturalEditor.draft.name=input.value;const save=ui.querySelector<HTMLButtonElement>('[data-action="culture-save"]');if(save){save.disabled=false;save.textContent='Uložit návrh';}const equip=ui.querySelector<HTMLButtonElement>('[data-action="culture-equip"]');if(equip)equip.disabled=culturalEditor.dirty||!culturalEditor.ids.length;return;}applyEditorInput(input);});
ui.addEventListener('focusout',e=>{if(editorValueEdit?.input===e.target)finishEditorInput();if(editorRangePointer===e.target)editorRangePointer=null;});
function finishEditorRange(){if(editorRangePointer&&editorValueEdit?.input===editorRangePointer)finishEditorInput();editorRangePointer=null;}
addEventListener('pointerup',finishEditorRange);addEventListener('lostpointercapture',e=>{if(editorRangePointer&&e.target===editorRangePointer){finishEditorInput(true);editorRangePointer=null;editor();}});addEventListener('pointercancel',()=>{if(editorRangePointer){finishEditorInput(true);editorRangePointer=null;editor();}});
function inputState():Input{const interaction=interactionInput.consume(),selection=currentFeedSelection(),creature=activeCreatureStage(state),biting=!!creature&&selection?.kind==='creature',speciesAction=pendingSpeciesAction??(biting&&speciesCombat&&(interaction.feed||pointerPump)?'bite':undefined);pendingSpeciesAction=undefined;if(control()==='command')return {...EMPTY_INPUT};const x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);const assisted=foraging.swimming;
 const command=foraging.input(state,{...(inSpace(state)&&keys.has('KeyB')?{homeBeacon:true}:{}),x:x*Math.cos(graphics.yaw)+z*Math.sin(graphics.yaw),z:z*Math.cos(graphics.yaw)-x*Math.sin(graphics.yaw),vertical:state.stage===0||creatureLand()?0:(keys.has('KeyQ')?1:0)-(keys.has('KeyC')?1:0),sprint:keys.has('ShiftLeft')||keys.has('ShiftRight'),...interaction,...(speciesAction?{speciesAction}:{}),pulse:interaction.pulse&&!(creature&&has(state.player.genome,'toxin')&&!speciesCombat),feed:(interaction.feed||pointerPump)&&!biting,feedSelection:selection});
 // Retire only explicit auto-bite selections. A manual selection stays pinned.
 if(assisted&&command.feed&&!interaction.feed&&!pointerPump)feedSelection=null;
 const thrust=challenge.validate(state)?.thrust;
 if(thrust)command.slipstream=thrust;
 return challenge.run?command:wayfinder.input(state,command,hudLayout.cellGuideEnabled,reefAssisted());
}
addEventListener('keydown',e=>{
 if(mode==='passage'){
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  filmKeys.add(e.code);
  e.preventDefault();
  if(!e.repeat&&['Escape','Space','Enter'].includes(e.code))endPassage();
  return;
 }
 if(filmKeys.has(e.code)&&e.repeat){e.preventDefault();return;}
 filmKeys.delete(e.code);
 if(!e.repeat)planning.tempo.stop();
 if(mode==='game'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
  const element=e.target as Element;
  if((e.code==='KeyU'&&!element.closest?.('input,textarea,select,[contenteditable]')&&roster(state))||
     ((e.code==='Space'||e.code==='Enter')&&element.closest?.('.plan-speed'))){
   e.preventDefault();
   if(!e.repeat&&!planning.active)planning.tempo.begin(state,e.code);
   return;
  }
  if(e.repeat&&(['KeyP','KeyO','KeyL'].includes(e.code)||planning.active&&['KeyR','KeyZ'].includes(e.code)||
    state.stage===1&&e.code==='KeyB'||inSpace(state)&&e.code==='KeyE')){e.preventDefault();return;}
 }
 if(mode==='album'){
  dialogKeydown(e,ui,()=>action('photo:back'));return;
 }
 if(mode==='lens'){
  if(e.code==='Escape'||e.code==='KeyO'){e.preventDefault();if(!e.repeat)action('photo:back');return;}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Space'&&!(e.target as HTMLElement).closest('button')){e.preventDefault();if(!e.repeat)action('photo:take');}
  if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();graphics.yaw+=e.code==='ArrowRight'?-.088:.088;}
  if(e.code==='ArrowDown'||e.code==='ArrowUp'){e.preventDefault();graphics.pitch=clamp(graphics.pitch+(e.code==='ArrowDown'?.06:-.06),.12,1.15);}
  if(e.code==='Equal'||e.code==='Minus')action('photo:'+(e.code==='Equal'?'in':'out'));
  if(e.code!=='KeyF')return;
 }
 if(mode==='game'&&!challenge.run&&['Enter','Space'].includes(e.code)&&(e.target as Element).closest?.('[data-route-hold]')){
  e.preventDefault();
  if(!e.repeat)wayfinder.begin(state);
  return;
 }
 if(mode==='game'&&e.code==='F6'){e.preventDefault();keys.clear();interactionInput.clear();foraging.clear();if(ui.contains(document.activeElement))canvas.focus();else ui.querySelector<HTMLElement>('.hud-panel > summary')?.focus();return;}if(dialogKeydown(e,ui,()=>action('close')))return;if(e.code==='F1'&&(mode==='game'||mode==='menu')){e.preventDefault();action('help');return;}if(mode==='ships'){if(e.code==='Escape'){e.preventDefault();action(shipStudio?.draft?'ship:cancel':'ship:close');return;}if((e.target as HTMLElement).matches('input,select,textarea'))return;if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();action(e.shiftKey?'ship:redo':'ship:undo');}if(e.code==='Delete'){e.preventDefault();action('ship:remove');}return;}if(mode==='buildings'){if(e.code==='Escape'){e.preventDefault();action(buildingStudio?.edit?'building:cancel':'building:close');return;}if((e.target as HTMLElement).matches('input,select,textarea'))return;if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();action(e.shiftKey?'building:redo':'building:undo');}if(e.code==='Delete'){e.preventDefault();action('building:remove');}return;}if(mode==='culture'&&e.code==='Escape'){e.preventDefault();switchMode('game');return;}if(mode==='editor'&&e.code==='Escape'&&(editorValueEdit||creatureGesture||draggingPart)){e.preventDefault();finishEditorInput(true);finishCreatureGesture(true);editor();return;}if(mode==='editor'&&skeletonMode&&creatureKey(e))return;if((e.target as HTMLElement).matches('input,select,textarea'))return;if(mode==='game'&&((e.code==='Tab'&&(!!(e.target as HTMLElement).closest('#ui')||inSpace(state)||inCommerce(state)||atSea(state)||!!activeField(state)||navigation(state)?.mode==='global'))||(['Space','Enter'].includes(e.code)&&!!(e.target as HTMLElement).closest('button,summary'))||(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.code)&&!!(e.target as HTMLElement).closest('#ui button,#ui summary'))))return;if(mode==='game'&&['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat){keys.add(e.code);return;}
 if(mode==='game'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
  if(e.code==='KeyO'){e.preventDefault();action('lens');return;}
  if(e.code==='Escape'&&!buildChoice&&roster(state)&&closeCommandMenus(ui,true)){e.preventDefault();return;}
  if(e.code==='KeyP'&&(roster(state)||planningCity(state))){e.preventDefault();action('plan');return;}
  if(planning.active){
   const cmd=({KeyL:'work',KeyR:'shape',KeyZ:'trim'} as Record<string,string>)[e.code];
   if(cmd){e.preventDefault();action('plan:'+cmd);return;}
   if(e.code==='Escape'&&!buildChoice&&!graphics.commandSelection.length){e.preventDefault();action('plan');return;}
  }
  if(e.code==='KeyP'&&(challenge.open||currentTrack(state))){e.preventDefault();action('currents');return;}
  if(challenge.run?.opponent&&e.code==='KeyL'){e.preventDefault();action('currents:trace');return;}
  if(challenge.run&&e.code==='KeyK'){e.preventDefault();action('currents:face');return;}
  if(!challenge.run&&!planetMap&&wayfinder.count){
   if(e.code==='KeyL'){e.preventDefault();action(e.shiftKey?'route-next:previous':'route-next');return;}
   if(e.code==='KeyK'){e.preventDefault();keys.add('KeyK');wayfinder.begin(state);canvas.focus({preventScroll:true});updateHud();return;}
   if(e.code==='KeyB'&&wayfinder.visible?.ration!==undefined){
    e.preventDefault();action('reef-gift:'+wayfinder.visible.ration);return;
   }
   if(e.code==='KeyE'&&inSpace(state)&&wayfinder.visible?.key==='E'&&wayfinder.visible.specimen){
    e.preventDefault();spaceSelected=wayfinder.visible.specimen;action('space-scan:'+spaceSelected);return;
   }
  }
 }
 if(mode==='game'&&inSpace(state)){
  const chart=ui.querySelector<HTMLDetailsElement>('#space-star-map');
  if(chart&&!challenge.run&&(e.code==='KeyM'||chart.open&&e.code==='Escape')){
   e.preventDefault();chart.open=!chart.open;canvas.focus({preventScroll:true});return;
  }
  if(e.code==='Space'){e.preventDefault();action('space-pulse');return;}
  if(e.code==='KeyR'){e.preventDefault();action('space-up');return;}if(e.code==='KeyV'){e.preventDefault();action('space-down');return;}
  if(!['Escape','KeyF','KeyJ'].includes(e.code)){if(['KeyB','KeyW','KeyA','KeyS','KeyD','KeyQ','KeyC','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))keys.add(e.code);return;}
 }
 if(mode==='game'&&!inSpace(state)&&navigation(state)){
  if(e.code==='KeyN'){e.preventDefault();action(navigation(state)!.mode==='global'?'atlas-close':'atlas');return;}
  if(navigation(state)!.mode==='global'){
   if(e.code==='Enter'&&(e.target as HTMLElement).closest('button'))return;
   const command=({ArrowLeft:'atlas-pan:left',ArrowRight:'atlas-pan:right',ArrowUp:'atlas-pan:up',ArrowDown:'atlas-pan:down',Equal:'atlas-zoom:in',Minus:'atlas-zoom:out',Enter:'travel-enter',Escape:'atlas-close'} as Record<string,string>)[e.code];
   if(command){e.preventDefault();action(command);return;}if(e.code!=='KeyF')return;
  }
  if((inCommerce(state)||atSea(state))&&!['Escape','KeyF'].includes(e.code))return;
  if(activeField(state)){
   if(e.code==='KeyE'){e.preventDefault();action('survey');return;}
   if(!['Escape','KeyF','KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;
  }
 }
 if(e.code==='Escape'){if(mode==='game'&&activeCreatureStage(state)&&(currentFeedSelection()||state.creatureStage!.encounter)){selectCreature(null);return;}if(mode==='game'&&(currentTribe()&&selectedMembers().length||currentMachines()&&selectedMachines().length)&&!buildChoice){selectUnits([]);return;}if(mode==='culture'){switchMode('game');return;}if(mode==='game'&&buildChoice){buildChoice=null;updateHud();return;}if(mode==='editor')action('cancel-editor');else if(mode==='game'||mode==='menu')action('pause');else action('close');return;}
 if(e.code==='KeyF'){if(document.fullscreenElement)void document.exitFullscreen();else void document.documentElement.requestFullscreen().catch(()=>{});return;}
 if(mode==='game'&&!activeField(state)&&activeCreatureStage(state)){
  // One gesture per press. A held key must not answer the next phrase.
  if(e.repeat&&(e.code==='KeyV'||e.code==='KeyB'||!speciesCombat&&/^Digit[1-4]$/.test(e.code))){e.preventDefault();return;}
  if(e.code==='KeyV'){e.preventDefault();action('communicate');return;}
  if(e.code==='KeyB'){e.preventDefault();action('species-mode');return;}
  if(/^Digit[1-4]$/.test(e.code)){e.preventDefault();action('species-action:'+(speciesCombat?COMBAT_ACTIONS:SOCIAL_ACTIONS)[Number(e.code.slice(5))-1]);return;}
 }
 if(mode==='game'&&currentPlanet()){
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^Digit[0-3]$/.test(e.code)){e.preventDefault();action('planet-biome:'+e.code.slice(-1));return;}
  if(e.code==='KeyM'){action('planet-map');return;}if(e.code==='Space'){action('planet-tool');return;}if(e.code==='KeyT'){action('planet-sample');return;}
  if(e.code==='KeyV'){const fleet=activeMachines(state)!.fleet.filter(v=>v.health>0),index=fleet.findIndex(v=>v.id===currentPlanet()!.activeMachine);action('planet-vehicle:'+fleet[(index+1)%fleet.length].id);return;}
 }
 if(mode==='game'&&(currentTribe()||currentMachines())&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.code==='KeyI'||/^Digit[1-4]$/.test(e.code))){
  e.preventDefault();useSquad(e.code==='KeyI'?'idle':e.code.slice(-1),e.shiftKey);return;
 }
 if(mode==='game'&&currentMachines()){if((e.ctrlKey||e.metaKey)&&e.code==='KeyA'){e.preventDefault();action('machine-all');return;}if(e.code==='KeyH'){action('machine-home');return;}if(e.code==='KeyG'){action('machine-next');return;}}
 if(mode==='game'&&currentTribe()){if((e.ctrlKey||e.metaKey)&&e.code==='KeyA'){e.preventDefault();action('tribe-all');return;}if(e.code==='Backspace'){e.preventDefault();action('tribe-home');return;}if(e.code==='KeyH'){action('tribe-home');return;}if(e.code==='KeyT'){action('tribe-ability');return;}if(e.code==='KeyG'){action('tribe-next');return;}}
 if (cellOverlay && ['KeyW','KeyA','KeyS','KeyD'].includes(e.code) && ui.contains(document.activeElement)) canvas.focus({preventScroll:true});
 if(e.code==='Tab'&&mode==='game'){action('editor');return;}if(e.code==='KeyJ'&&mode==='game'){action('journal');return;}if(e.code==='KeyG'&&mode==='game'){action('gate');return;}if(mode==='game'){keys.add(e.code);if(!['KeyQ','KeyV'].includes(e.code)||creatureLand()||e.code==='KeyV'&&activeCreatureStage(state))interactionInput.keyDown(e.code);}
});addEventListener('keyup',e=>{filmKeys.delete(e.code);planning.tempo.stop(e.code);if(e.code==='KeyK'||(['Space','Enter'].includes(e.code)&&!keys.has('KeyK')))wayfinder.release();keys.delete(e.code);interactionInput.keyUp(e.code);});addEventListener('blur',()=>{planning.tempo.stop();pointerPump=false;uiPointerHeld=false;pendingSpeciesAction=undefined;keys.clear();interactionInput.clear();foraging.clear();simulationClock.reset();creatureTrial.suspend();if(mode==='editor'){finishCreatureGesture(true);finishEditorInput();editor();}if(mode==='game')openModal('pause');});document.addEventListener('visibilitychange',()=>{pointerPump=false;uiPointerHeld=false;pendingSpeciesAction=undefined;keys.clear();interactionInput.clear();foraging.clear();simulationClock.reset();creatureTrial.suspend();syncSound();if(document.hidden&&mode==='game')openModal('pause');});addEventListener('resize',()=>graphics.resize());
addEventListener('blur',()=>{if(passage){filmFrame=null;filmBlurred=true;syncSound();}});
addEventListener('focus',()=>{if(passage){filmFrame=null;filmBlurred=false;syncSound();}});
document.addEventListener('visibilitychange',()=>filmFrame=null);
addEventListener('resize',()=>filmFrame=null);
let shipDrag:{x:number;y:number;button:number;distance:number}|null=null;
ui.addEventListener('contextmenu',e=>{if(mode==='ships')e.preventDefault();});
ui.addEventListener('pointerdown',e=>{if(mode==='ships'&&(e.target as HTMLElement).id==='ship-viewport'){shipDrag={x:e.clientX,y:e.clientY,button:e.button,distance:0};(e.target as HTMLElement).setPointerCapture(e.pointerId);}});
ui.addEventListener('pointermove',e=>{if(shipDrag&&shipPreview){const dx=e.clientX-shipDrag.x,dy=e.clientY-shipDrag.y;shipDrag.distance+=Math.hypot(dx,dy);shipDrag.x=e.clientX;shipDrag.y=e.clientY;if(shipDrag.button===2){shipPreview.yaw-=dx*.008;shipPreview.pitch=clamp(shipPreview.pitch+dy*.006,-.1,1.1);}}});
ui.addEventListener('pointerup',e=>{if(shipDrag&&shipStudio&&shipPreview&&shipDrag.button===0&&shipDrag.distance<5){const view=document.getElementById('ship-viewport');if(view){shipStudio.selected=shipPreview.pick(e.clientX,e.clientY,view.getBoundingClientRect());shipsUI();}}shipDrag=null;});
ui.addEventListener('pointercancel',()=>{shipDrag=null;});
ui.addEventListener('wheel',e=>{if((e.target as HTMLElement).id==='ship-viewport'&&shipPreview){e.preventDefault();shipPreview.zoom=clamp(shipPreview.zoom+e.deltaY*.01,8,25);}},{passive:false});
let buildingDrag:{x:number;y:number;button:number;distance:number}|null=null;
ui.addEventListener('contextmenu',e=>{if(mode==='buildings')e.preventDefault();});
ui.addEventListener('pointerdown',e=>{if((e.target as HTMLElement).id!=='building-viewport'||!buildingPreview)return;buildingDrag={x:e.clientX,y:e.clientY,button:e.button,distance:0};(e.target as HTMLElement).setPointerCapture(e.pointerId);(e.target as HTMLElement).focus();});
ui.addEventListener('pointermove',e=>{const d=buildingDrag,p=buildingPreview;if(!d||!p)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.distance+=Math.hypot(dx,dy);d.x=e.clientX;d.y=e.clientY;if(d.button===2){p.yaw-=dx*.008;p.pitch=clamp(p.pitch+dy*.006,-.1,1.1);}});
ui.addEventListener('pointerup',e=>{const d=buildingDrag;buildingDrag=null;const view=document.getElementById('building-viewport');if(d&&d.button===0&&d.distance<5&&buildingPreview&&buildingStudio?.edit&&view){buildingStudio.edit.selected=buildingPreview.pick(e.clientX,e.clientY,view.getBoundingClientRect());buildingsUI();}});
ui.addEventListener('pointercancel',()=>{buildingDrag=null;});
ui.addEventListener('wheel',e=>{if((e.target as HTMLElement).id==='building-viewport'&&buildingPreview){e.preventDefault();buildingPreview.zoom=clamp(buildingPreview.zoom+e.deltaY*.01,8,23);}},{passive:false});
const canvas=graphics.renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Náhled tvora a konstrukční madla');canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('wheel',e=>{e.preventDefault();if(mode==='passage')return;if(mode==='lens'){action(e.deltaY<0?'photo:in':'photo:out');return;}if(mode==='editor')graphics.editorZoom=clamp(graphics.editorZoom+e.deltaY*.008,5,22);else graphics.zoom=clamp(graphics.zoom+e.deltaY*.015,control()==='command'?18:13,control()==='command'?60:45);},{passive:false});
canvas.addEventListener('pointerdown',e=>{
 if(mode==='passage')return;
 if(mode==='game'&&roster(state))closeCommandMenus(ui);
 if(mode==='editor')finishEditorInput();movingPointer=true;draggingPart=false;pointerButton=e.button;pointerTravel=0;lastPointer={x:e.clientX,y:e.clientY};commandStart={...lastPointer};canvas.setPointerCapture(e.pointerId);if(mode==='editor'&&e.button===0&&!graphics.hideHandles){const handle=skeletonMode&&creatureView==='build'?graphics.pickCreatureHandle(e.clientX,e.clientY):null;if(handle){creatureEdit.selection=handle.selection;creaturePanel=handle.selection.kind==='spine'?'body':'parts';selected='partId' in handle.selection?handle.selection.partId:null;const drag=graphics.beginCreatureDrag(e.clientX,e.clientY,handle);if(drag){beginCreatureEdit(creatureEdit);creatureGesture={handle,drag,source:cloneGenome(creatureEdit.draft)};}editor();canvas.focus();return;}const picked=graphics.pickPart(e.clientX,e.clientY);if(picked){selected=picked;editingBody=false;draggingPart=true;if(draft.kind==='organism'){creatureEdit.selection={kind:'part',partId:picked};beginCreatureEdit(creatureEdit);}else{undo.push(cloneBlueprint(draft));if(undo.length>40)undo.shift();redo=[];}editor();}}});
canvas.addEventListener('pointerleave',()=>planning.leave());
canvas.addEventListener('pointermove',e=>{if(!movingPointer){if(mode==='game'&&(planning.active||buildChoice))planning.aim(e.clientX,e.clientY);return;}planning.leave();const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;pointerTravel+=Math.hypot(dx,dy);lastPointer={x:e.clientX,y:e.clientY};if(mode==='lens'){graphics.yaw-=dx*.005*settings.sensitivity;graphics.pitch=clamp(graphics.pitch+dy*.004,.12,1.15);return;}if(mode==='editor'){if(pointerButton===2||graphics.hideHandles){graphics.editorYaw-=dx*.008*settings.sensitivity;graphics.editorPitch=clamp(graphics.editorPitch+dy*.006,-.15,.9);}else if(pointerButton===0&&creatureGesture){moveCreatureHandle(e.clientX,e.clientY);}else if(pointerButton===0&&draggingPart&&selected&&!(skeletonMode&&creatureView==='try'&&draft.kind==='organism'&&draft.version===2)){const part=draft.parts.find(p=>p.id===selected);if(part){const point=graphics.attachmentAt(e.clientX,e.clientY);if(point){if(pointerTravel>=3){part.axial=point.axial;part.angle=point.angle;syncCreatureDraft();editorValuesDirty=true;}}}}}else if(mode==='game'&&control()==='command'&&pointerButton===0&&!buildChoice){selectionBox.style.display=pointerTravel>=6?'block':'none';Object.assign(selectionBox.style,{left:Math.min(commandStart.x,e.clientX)+'px',top:Math.min(commandStart.y,e.clientY)+'px',width:Math.abs(commandStart.x-e.clientX)+'px',height:Math.abs(commandStart.y-e.clientY)+'px'});}else if(mode==='game'&&pointerButton===2&&!fixedWaterView()){graphics.yaw-=dx*.005*settings.sensitivity;graphics.pitch=clamp(graphics.pitch+dy*.004,.25,.95);}});
function finishPointer(e:PointerEvent){const wasMoving=movingPointer,wasDraggingPart=draggingPart,wasCreature=!!creatureGesture;if(wasCreature||wasDraggingPart)finishCreatureGesture(e.type!=='pointerup');movingPointer=false;draggingPart=false;selectionBox.style.display='none';
 if(wasMoving&&mode==='editor'){
  if(graphics.hideHandles)return;
  let pickedBody=false;
  if(e.type==='pointerup'&&pointerButton===0&&pointerTravel<6&&!wasDraggingPart&&!wasCreature&&draft.kind==='organism'){const point=graphics.attachmentAt(e.clientX,e.clientY);if(point){if(skeletonMode){const g=creatureEdit.draft.version===2?creatureEdit.draft:upgradeCreatureGenome(creatureEdit.draft);const nearest=g.body.spine.reduce((a,b)=>Math.abs(a.axial-point.axial)<Math.abs(b.axial-point.axial)?a:b);creatureEdit.selection={kind:'spine',nodeId:nearest.id};creaturePanel='body';}else selectedSpine=spineIndex(point.axial);editingBody=true;pickedBody=true;}}
  editor();
  if(!pickedBody&&!wasCreature&&!wasDraggingPart&&pointerButton===0&&pointerTravel<6){creatureEdit.selection=null;selected=null;editor();}
  if(pickedBody)ui.querySelector('.body-shape')?.scrollIntoView({block:'nearest'});
 }
 else if(wasMoving&&mode==='game'&&inSpace(state)&&!challenge.run&&e.type==='pointerup'&&pointerButton===0&&pointerTravel<6){
  const id=spaceGraphics.pickSpecimen(state,e.clientX,e.clientY,canvas.getBoundingClientRect());
  if(id){focusSpecimen(id);canvas.focus({preventScroll:true});}
 }
 else if(wasMoving&&mode==='game'&&!inSpace(state)&&!inCommerce(state)&&!atSea(state)&&!activeField(state)&&navigation(state)?.mode!=='global'&&e.type==='pointerup'){
  if(control()==='body'&&pointerButton===0&&pointerTravel<6){const hit=graphics.pickWorld(state,e.clientX,e.clientY);foraging.select(state,hit);if(hit)audio.play('select',e.clientX/innerWidth-0.5);selectCreature(hit);}
  else if(currentMachines()){
   const m=currentMachines()!,append=e.shiftKey;
   if(pointerButton===0){if(pointerTravel>=6)selectUnits(graphics.selectCommand(state,{left:commandStart.x,top:commandStart.y,right:e.clientX,bottom:e.clientY}).filter(u=>u.kind==='machine'),append);else{const hit=graphics.pickCommand(state,e.clientX,e.clientY);selectUnits(hit?.kind==='machine'?[hit]:[],append,true);}}
   else if(pointerButton===2&&pointerTravel<6){const hit=graphics.pickCommand(state,e.clientX,e.clientY),ids=selectedMachines();if(hit?.kind==='spring')commandResult(issueMachineOrder(state,ids,'gather',hit,append));else if(hit?.kind==='region')commandResult(issueMachineOrder(state,ids,m.archetype==='restoration'?'build':m.archetype==='predator'?'attack':'socialize',hit,append));else{const pos=graphics.commandGround(state,e.clientX,e.clientY);if(pos)commandResult(moveSelection(ids,pos,append));}}
  }
  else if(currentTribe()){
   const append=e.shiftKey;
   if(pointerButton===0&&buildChoice&&pointerTravel<6){const pos=graphics.commandGround(state,e.clientX,e.clientY);if(pos){const result=buildTribeHut(state,buildChoice.kind,buildChoice.tool,pos,selectedMembers());if(result.ok)buildChoice=null;commandResult(result,'build');}}
   else if(pointerButton===0&&!buildChoice){
    if(pointerTravel>=6)selectUnits(graphics.selectCommand(state,{left:commandStart.x,top:commandStart.y,right:e.clientX,bottom:e.clientY}),append);
    else{const hit=graphics.pickCommand(state,e.clientX,e.clientY);selectUnits(hit?.kind==='member'?[hit]:[],append,true);}
   }else if(pointerButton===2&&pointerTravel<6){
    const hit=graphics.pickCommand(state,e.clientX,e.clientY),ids=selectedMembers();
    if(hit?.kind==='food')commandResult(issueTribeOrder(state,ids,'gather',hit,append));
    else if(hit?.kind==='creature')commandResult(issueTribeOrder(state,ids,'attack',hit,append));
    else if(hit?.kind==='hut'&&currentTribe()!.huts.some(h=>h.id===hit.id&&h.progress<1))commandResult(issueTribeOrder(state,ids,'build',hit,append));
    else if(hit?.kind==='neighbour-unit'){const n=currentTribe()!.neighbours.find(n=>n.society?.members.some(u=>u.id===hit.id));commandResult(issueTribeOrder(state,ids,e.altKey?'socialize':n&&n.relation>=0?'socialize':'attack',hit,append));}
    else if(hit?.kind==='neighbour')commandResult(issueTribeOrder(state,ids,e.altKey?'attack':'socialize',hit,append));
    else{const pos=graphics.commandGround(state,e.clientX,e.clientY);if(pos)commandResult(moveSelection(ids,pos,append));}
   }
  }
 }
}
canvas.addEventListener('pointerup',finishPointer);canvas.addEventListener('pointercancel',finishPointer);canvas.addEventListener('lostpointercapture',finishPointer);
let fieldAutosaveFrames=0;
const ecologyAudioTimes = new WeakMap<object, number>();
function tick(input:Input) {
 if(mode!=='game'||planning.active)return;
 playStep(input);
 if(!challenge.run || mode!=='game')return;
 const event=challenge.advance(state);
 if(event==='finish')audio.play('success');
 else if(event) {
  const hz=event==='heart' ? [523,587,659,784,880][Math.min(4,challenge.run.streak-1)] : event==='start' ? 392 : 330;
  audio.voice({wave:'sine',frequency:hz,gain:.05,endFrequency:hz*1.5,duration:.29});
 }
 if(event)updateHud();
}
function playStep(input:Input){if(inSpace(state)){const wasInTransit=!!state.space!.leg,from={...state.space!.location!.pos},couldBoost=state.space!.ship!.energy>1,beforeAction=state.space!.expedition?.nextAction??0,shipHealth=state.space!.ship!.health,beforeEvent=state.space!.events?.nextAction??0;step(state,input);direction.flight(state,input,wasInTransit,from,couldBoost);const incident=state.space!.events?.actions.find(row=>row.serial>=beforeEvent&&(row.kind==='quarantine'||row.kind==='pirate'));if(incident){persistState();audio.play('warning');}if(state.space!.ship!.health<shipHealth)audio.play(state.space!.ship!.health===0?'death':'hurt');else if(shipHealth===0&&state.space!.ship!.health>0){persistState();audio.play('success');}const expedition=state.space!.expedition;if(expedition?.version===2&&expedition.biosphere.version===2&&state.space!.elapsed-(ecologyAudioTimes.get(expedition)??-1)>=.6){const events=expedition.actions.filter(row=>row.serial>=beforeAction&&(row.kind==='birth'||row.kind==='death'));if(events.length){audio.play(events.some(row=>row.kind==='death')?'hurt':'tend');ecologyAudioTimes.set(expedition,state.space!.elapsed);}}if(++fieldAutosaveFrames>=1800){persistState();fieldAutosaveFrames=0;}return;}if(navigation(state)?.mode==='global')return;if(inCommerce(state)||atSea(state)||activeField(state)){const towers=cityAt(state)?.economy?.buildings.filter(b=>b.kind==='tower').map(b=>({id:b.id,cooldown:b.defense!.cooldown}))??[];step(state,input);if(towers.some(t=>(cityAt(state)?.economy?.buildings.find(b=>b.id===t.id)?.defense?.cooldown??0)>t.cooldown))audio.play('strike');if(++fieldAutosaveFrames>=1800){persistState();fieldAutosaveFrames=0;}return;}chiefObserver.observe(state);domesticationObserver.observe(state);musicObserver.observe(state);if(state.player.genome.version===2)worldVoice.observe(state.player.genome,state.player.creatureActions?.communicationSerial??0);const before={tier:cellTier(state),speciesCue:state.creatureStage?.cue,meals:state.player.meals,bonds:state.player.bonds.length,health:state.player.health,oxygen:state.player.oxygen,discovered:state.campaign.discoveries.length,parts:(activeCell(state)??discoveryState(state))?.parts.length??0,restored:state.world.patches.reduce((n,p)=>n+p.restored,0),cooldown:state.player.cooldown,recharge:state.player.abilityRecharge};step(state,input);direction.body(state,input);audio.voice(chiefObserver.observe(state));audio.voice(domesticationObserver.observe(state));audio.voice(musicObserver.observe(state));if(state.creatureStage?.cue&&state.creatureStage.cue!==before.speciesCue){const cue=state.creatureStage.cue;if(COMBAT_ACTIONS.some(a=>a===cue.action))audio.play(cue.action as typeof COMBAT_ACTIONS[number]);else audio.play(cue.success?'signal':'reject');}if(state.player.genome.version===2)audio.voice(worldVoice.observe(state.player.genome,state.player.creatureActions?.communicationSerial??0));if(state.stage===1){if(before.oxygen>=24&&state.player.oxygen<24)audio.play('warning');const measured=(state.player.oxygen-before.oxygen)*60;oxygenReading={world:state.world,rate:state.player.oxygen>=99.95&&measured>=0?0:oxygenReading?.world===state.world?oxygenReading.rate*.8+measured*.2:measured};}if(state.player.meals>before.meals)audio.play(cellTier(state)>before.tier?'growth':'eat',sitePan(state,graphics.yaw));if(state.player.bonds.length>before.bonds)audio.play('bond');if(state.player.health<before.health-1)audio.play('hurt');if(state.campaign.discoveries.length>before.discovered||((activeCell(state)??discoveryState(state))?.parts.length??0)>before.parts)audio.play('discover');if(state.world.patches.reduce((n,p)=>n+p.restored,0)>before.restored)audio.play('tend');if(input.pulse&&(state.journey.legacy?before.cooldown<=0&&state.player.cooldown>0:state.player.abilityRecharge>before.recharge))audio.play('pulse');if(state.deathReason){audio.play('death');switchMode('death');}else if(awaitingOrganismVictory(state)||awaitingPlanetVictory(state)){persistState();audio.play('evolve');switchMode('won');}if(state.tick-autoSaveTick>=1800){persistState();autoSaveTick=state.tick;}}
let previous=performance.now(),uiTime=0;const frameTimes:number[]=[];
function frame(now:number){const elapsed=(now-previous)/1000;previous=now;const dt=Math.min(.05,elapsed);const speciesCue=state.creatureStage?.cue,speciesEncounter=state.creatureStage?.encounter;
 if(passage){
  if(!document.hidden&&!filmBlurred&&(!manualTime||filmFrame===null)){
   // Use elapsed foreground time, independent of the physics tick cap.
   // Bound a shader compile or other stall so it cannot skip the whole reveal.
   const stamp=performance.now();
   const delta=filmFrame===null?0:clamp((stamp-filmFrame)/1000,0,.5);
   drawPassage(delta);
   if(passage)filmFrame=filmFrame===null?performance.now():stamp;
  }
  if(passage){requestAnimationFrame(frame);return;}
 }
 const cellWaiting = cellOverlay && state.player.cooldown > 0;
 const steps=simulationClock.advance(now,mode==='game'&&!manualTime&&!planning.active);
 for(let i=0;i<steps&&mode==='game';i++){
  if(planning.tempo.active)planning.tempo.advance(state,()=>tick(inputState()));
  else tick(inputState());
 }
 if(mode==='game'&&navigation(state)?.mode!=='global'&&control()==='command')graphics.panCommand((keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0),dt);
 // Accepted actions must show their cooldown and next response in this frame.
 const cellActionChanged = cellOverlay && cellWaiting !== (state.player.cooldown > 0);
 uiTime+=dt;if(uiTime>.15||cellActionChanged||speciesCue!==state.creatureStage?.cue||speciesEncounter!==state.creatureStage?.encounter){updateHud();refreshCreatureTrialControls();uiTime=0;}
 if(mode==='editor'&&editorValuesDirty)refreshEditorValues();
 if(mode==='editor'&&draft.kind==='organism'){
  const revision=creaturePreview();
  if(revision.anatomy&&revision.genome.version===2){
   creatureTrial.advance(now,creatureView==='try'&&skeletonMode&&!document.hidden,revision.anatomy);
   const p=creatureTrial.preview!;audio.voice(previewVoice.observe(p.genome,p.runtime.actions.communicationSerial,revision.anatomy));
   graphics.creaturePreview=creatureView==='try'?p:null;
  }else graphics.creaturePreview=null;
 }
 const lens=mode==='lens';
 const camera=inSpace(state)?spaceGraphics.camera:inCommerce(state)?commerceGraphics.camera:atSea(state)?seaGraphics.camera:activeField(state)?fieldGraphics.camera:graphics.camera;
 if(camera.zoom!==fieldCamera.magnification){camera.zoom=fieldCamera.magnification;camera.updateProjectionMatrix();}
 graphics.photograph=lens;
 planning.place(ui,graphics,state,mode==='game'&&currentTribe()?buildChoice:null);
 graphics.trackingPath=mode==='game' && !!ui.dataset.guidance;
 const race=challenge.validate(state);
 graphics.race=inSpace(state)?null:race;
 spaceGraphics.race=inSpace(state)?race:null;
 if(!inSpace(state))spaceGraphics.dispose();
 if(!atSea(state))seaGraphics.dispose();
 if(!inCommerce(state))commerceGraphics.dispose();
 if(mode==='ships'){const draft=shipStudio?.draft,view=document.getElementById('ship-viewport');graphics.renderer.domElement.style.visibility=draft?'visible':'hidden';if(draft&&view){shipPreview??=new ShipPreview();shipPreview.render(graphics.renderer,draft,shipStudio!.selected,view.getBoundingClientRect());}}
 else if(mode==='buildings'){const c=buildingStudio?.preview(),view=document.getElementById('building-viewport');graphics.renderer.domElement.style.visibility=c?'visible':'hidden';if(c&&view){buildingPreview??=new BuildingPreview();buildingPreview.render(graphics.renderer,c,buildingStudio!.edit!.selected,view.getBoundingClientRect());}}
 else if(mode!=='menu'&&mode!=='editor'&&mode!=='culture'&&inSpace(state)){graphics.renderer.domElement.style.visibility='visible';spaceGraphics.render(graphics.renderer,state,graphics.yaw,graphics.pitch,graphics.zoom,settings.reducedMotion,aimedSpecimen(),settings.quality,lens);}
 else if(mode!=='menu'&&mode!=='editor'&&mode!=='culture'&&navigation(state)?.mode==='global'){graphics.renderer.domElement.style.visibility='hidden';}
 else if(mode!=='menu'&&mode!=='editor'&&mode!=='culture'&&inCommerce(state)){graphics.renderer.domElement.style.visibility='visible';commerceGraphics.render(graphics.renderer,state,graphics.yaw,graphics.pitch,graphics.zoom,settings.reducedMotion,settings.quality,lens);}
 else if(mode!=='menu'&&mode!=='editor'&&mode!=='culture'&&atSea(state)){graphics.renderer.domElement.style.visibility='visible';seaGraphics.render(graphics.renderer,state,graphics.yaw,graphics.pitch,graphics.zoom,settings.reducedMotion,settings.quality,lens);}
 else if(mode!=='menu'&&mode!=='editor'&&mode!=='culture'&&activeField(state)){graphics.renderer.domElement.style.visibility='visible';const plan=mode==='game'&&ui.querySelector('.city-panel[open] .city-construction[open]')?cityBlueprint(state):null;
  const guide=mode==='game'&&wayfinder.visible?.founding?wayfinder.visible:null;
  fieldGraphics.render(graphics.renderer,state,graphics.yaw,graphics.pitch,graphics.zoom,settings.reducedMotion,settings.quality,plan,lens,guide?.pos);}
 else {fieldGraphics.dispose();graphics.renderer.domElement.style.visibility='visible';graphics.render(state,document.hidden?0:dt,mode==='editor'||mode==='culture'?'editor':mode==='menu'?'menu':'game',mode==='culture'?state.player.genome:mode==='editor'?(draft.kind==='organism'?creaturePreview().genome:draft):undefined,currentFeedSelection(),cellOverlay?.prompt?.target);}
 positionGuidance();
 if(mode==='game'&&elapsed<.5){frameTimes.push(elapsed*1000);if(frameTimes.length>12000)frameTimes.shift();}
 requestAnimationFrame(frame);
}
(window as unknown as Record<string,unknown>).render_game_to_text=()=>JSON.stringify({...summary(activeField(state)?{...state,world:campaignWorld(state)}:state),mode,passage:passage?.clock.summary()??null,space:state.space,spaceCamera:inSpace(state)?spaceGraphics.cameraState():null,starRoute:inSpace(state)?plottedCourse(state):null,spaceSelected:inSpace(state)?aimedSpecimen():null,spaceTargets:inSpace(state)?foreignSpecimenTargets(state).map(t=>({id:t.life.id,key:t.life.taxonKey,pos:t.life.pos,distance:t.distance,scanned:t.scanned})):[],shipStudio:mode==='ships'&&shipStudio?{draft:shipStudio.draft,selected:shipStudio.selected,entries:shipStudio.entries,undo:shipStudio.undo.length,redo:shipStudio.redo.length}:null,mobilization:state.mobilization,civilization:state.civilization,commerce:state.commerce,commerceCamera:inCommerce(state)?commerceGraphics.cameraState():null,maritime:state.maritime,seaCamera:atSea(state)?seaGraphics.cameraState():null,military:state.military,fieldCamera:activeField(state)?fieldGraphics.cameraState():null,buildingStudio:mode==='buildings'&&buildingStudio?{kind:buildingStudio.kind,entries:buildingStudio.entries,edit:buildingStudio.edit,targets:buildingPreview&&document.getElementById('building-viewport')?buildingPreview.targets(document.getElementById('building-viewport')!.getBoundingClientRect()):[],camera:buildingPreview?{yaw:buildingPreview.yaw,pitch:buildingPreview.pitch,zoom:buildingPreview.zoom}:null}:null,navigation:navigation(state)?{mode:navigation(state)!.mode,selectedCell:navigation(state)!.selectedCell,camera:navigation(state)!.camera,visits:navigation(state)!.visits,field:activeField(state),notice:navigation(state)!.notice}:null,cultureEditor:mode==='culture'&&culturalEditor?{draft:culturalEditor.draft,ids:culturalEditor.ids,dirty:culturalEditor.dirty}:null,library:mode==='library'?libraryEntries.map(c=>({id:c.id,name:c.genome.name,revision:c.revision})):null,libraryEditing:!!libraryEditing,vehicleLibrary:mode==='vehicles'?vehicleEntries:null,vehicleEditing:!!vehicleEditing,speciesCombat,creatureThreats:activeCreatureStage(state)?state.journey.hunters.filter(h=>h.stage===2).map(h=>({id:h.id,phase:h.phase,remaining:h.time,aim:h.aim,target:state.world.creatures.find(c=>c.id===h.id)?.target??null})):[],speciesTarget:activeCreatureStage(state)?state.world.creatures.find(c=>c.health>0&&c.id===(currentFeedSelection()?.kind==='creature'?currentFeedSelection()!.id:state.creatureStage?.encounter?.target))??null:null,speciesTargets:activeCreatureStage(state)?state.world.creatures.filter(c=>state.creatureStage!.nests.some(n=>n.residents.includes(c.id))).map(c=>({id:c.id,species:c.species,screen:graphics.worldLabelPosition(c.pos)})):[],planetMap,planetBiome:graphics.planetFocus,planetTargets:currentPlanet()?planetSampleTargets(state):[],feedSelection:currentFeedSelection(),cargo:state.journey.cargo,path:mode==='game'&&!challenge.run&&wayfinder.visible?{...wayfinder.visible,moving:wayfinder.moving,blocked:wayfinder.blocked,controls:'L · další cíl, drž K · vést'}:null,currents:challenge.summary(state),cellPrompt:cellOverlay?.prompt??null,journeyGuide:inSpace(state)||activeField(state)?null:cellGuide(state)??journeyGuide(state),oxygenGuidance:oxygenGuidance(state,oxygenReading?.world===state.world?oxygenReading.rate:0),controlModel:control(),album:fieldCamera.summary(),tactics:planning.summary(state),commandSelection:graphics.commandSelection,commandTargets:control()==='command'?graphics.commandScreenTargets(state):[],buildChoice,feedTarget:control()==='body'&&!activeField(state)?feedTarget(state,currentFeedSelection()):null,coordinateSystem:'right-handed: +X east, +Y up, +Z south; controls camera-relative; world [-78,78]',camera:{projection:graphics.camera.type,reefAssist:reefAssisted(),yaw:graphics.yaw,pitch:graphics.pitch,zoom:graphics.zoom,effectiveZoom:state.stage===2?coastalCameraZoom(graphics.zoom):cellCameraZoom(state,graphics.zoom),bodyScale:cellScale(state),position:{x:graphics.camera.position.x,y:graphics.camera.position.y,z:graphics.camera.position.z}},creatureCapabilities:state.player.genome.version===2?creatureCapabilities(state.player.genome):null,editor:mode==='editor'?{projection:graphics.editorProjection(),capabilities:draft.kind==='organism'?creaturePreview().capabilities:null,draft:draft.kind==='organism'?toGenome(draft):draft,selected,selectedSpine:editingBody&&draft.kind==='organism'?selectedSpine:null,sections:draft.kind==='organism'?graphics.editorSectionTargets():[],creatureSelection:creatureEdit.selection,handles:skeletonMode?graphics.creatureHandleTargets():[],panel:skeletonMode?creaturePanel:null,view:creatureView,preview:graphics.previewMode,trial:creatureTrial.preview,trialWalking:creatureTrial.walking,history:{undo:historyUndo().length,redo:historyRedo().length,pending:!!creatureEdit.before},cost:editorQuote(draft).cost}:null,render:graphics.metrics()});
(window as unknown as Record<string,unknown>).lumavora_metrics=()=>({samples:[...frameTimes],...graphics.metrics(),width:innerWidth,height:innerHeight,quality:settings.quality,stage:state.stage});
if(import.meta.env.DEV)(window as unknown as Record<string,unknown>).advanceTime=async(ms:number)=>{if(passage){drawPassage(ms/1000);return;}const frames=Math.min(36000,Math.max(0,Math.round(ms/(1000/60))));for(let i=0;i<frames;i++)tick(inputState());updateHud();graphics.render(state,1/60,mode==='editor'?'editor':mode==='menu'?'menu':'game',mode==='editor'?(draft.kind==='organism'?creaturePreview().genome:draft):undefined,currentFeedSelection(),cellOverlay?.prompt?.target);positionGuidance();};
renderUI();requestAnimationFrame(frame);

ui.addEventListener('click',event=>{const cell=(event.target as Element).closest('[data-cell]')?.getAttribute('data-cell');if(cell!==null&&cell!==undefined&&mode==='game'&&navigation(state)?.mode==='global')action('atlas-select:'+cell);});
