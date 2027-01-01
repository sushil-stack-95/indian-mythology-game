using UnityEngine;
using UnityEngine.Events;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Coordinates boss activation with the Jatayu intro and encounter completion events.</summary>
    public sealed class JatayuBossEncounterDirector : MonoBehaviour
    {
        [SerializeField] private JatayuCutsceneDirector cutscene;
        [SerializeField] private JatayuBossController boss;
        [SerializeField] private bool playIntro = true;
        [SerializeField] private UnityEvent onEncounterStarted;
        [SerializeField] private UnityEvent onEncounterWon;

        private bool started;
        private bool completed;

        public void StartEncounter()
        {
            if (started || completed || boss == null) return;
            started = true;
            if (playIntro && cutscene != null)
                cutscene.PlayChapterIntro(BeginBossFight);
            else
                BeginBossFight();
        }

        public void SkipIntro()
        {
            if (cutscene != null && cutscene.IsPlaying) cutscene.SkipIntro();
        }

        private void BeginBossFight()
        {
            if (completed || boss == null) return;
            boss.BeginEncounter();
            onEncounterStarted?.Invoke();
        }

        /// <summary>Connect this method to the boss controller's On Defeated UnityEvent.</summary>
        public void CompleteEncounter()
        {
            if (completed) return;
            completed = true;
            onEncounterWon?.Invoke();
        }

        public void ResetEncounter()
        {
            if (cutscene != null && cutscene.IsPlaying) cutscene.SkipIntro();
            boss?.ResetBoss();
            started = false;
            completed = false;
        }
    }
}