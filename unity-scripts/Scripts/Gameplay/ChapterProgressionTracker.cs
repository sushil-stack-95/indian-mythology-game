using System;
using UnityEngine;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>
    /// Persists the highest unlocked chapter locally and exposes an event for chapter-select UI.
    /// Attach once in each gameplay scene and assign that scene's ChapterManager.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class ChapterProgressionTracker : MonoBehaviour
    {
        private const string HighestUnlockedKey = "Jatayu.HighestUnlockedChapter";

        [SerializeField] private ChapterManager chapterManager;
        [SerializeField, Min(1)] private int campaignChapterCount = 5;

        public event Action<int> ChapterUnlocked;

        public int HighestUnlockedChapter => Mathf.Max(1, PlayerPrefs.GetInt(HighestUnlockedKey, 1));

        private void OnEnable()
        {
            if (chapterManager != null)
                chapterManager.ChapterCompleted += HandleChapterCompleted;
        }

        private void OnDisable()
        {
            if (chapterManager != null)
                chapterManager.ChapterCompleted -= HandleChapterCompleted;
        }

        public bool IsChapterUnlocked(int chapterIndex)
        {
            return chapterIndex >= 1 && chapterIndex <= HighestUnlockedChapter;
        }

        public void ResetProgressForDevelopment()
        {
            PlayerPrefs.DeleteKey(HighestUnlockedKey);
            PlayerPrefs.Save();
            ChapterUnlocked?.Invoke(1);
        }

        private void HandleChapterCompleted()
        {
            if (chapterManager == null) return;
            // Endless mode (chapter index 0) must not unlock a campaign chapter.
            if (chapterManager.ChapterIndex < 1) return;

            int nextChapter = chapterManager.ChapterIndex + 1;
            if (nextChapter > Mathf.Max(1, campaignChapterCount) || nextChapter <= HighestUnlockedChapter) return;

            PlayerPrefs.SetInt(HighestUnlockedKey, nextChapter);
            PlayerPrefs.Save();
            ChapterUnlocked?.Invoke(nextChapter);
        }
    }
}
