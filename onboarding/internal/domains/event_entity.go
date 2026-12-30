package domains

import (
	"context"
	"time"

	"github.com/google/uuid"
)

type EventType string

const (
	EventTourStarted   EventType = "tour_started"
	EventHintShown     EventType = "hint_shown"
	EventHintCompleted EventType = "hint_completed"
	EventHintSkipped   EventType = "hint_skipped"
	EventTourCompleted EventType = "tour_completed"
	EventTourDismissed EventType = "tour_dismissed"
)

type TourEvent struct {
	AppId         uuid.UUID
	EventId       uuid.UUID
	AttemptId     uuid.UUID
	SubjectId     string
	TourId        uuid.UUID
	TourVersionId uuid.UUID
	HintId        *uuid.UUID
	Type          EventType
}

type StepAnalytics struct {
	HintId        uuid.UUID  `json:"hint_id"`
	Step          int        `json:"step"`
	Title         string     `json:"title"`
	Shown         int        `json:"shown"`
	Completed     int        `json:"completed"`
	Skipped       int        `json:"skipped"`
	DropOff       int        `json:"drop_off"`
	NotCompleted  int        `json:"not_completed"`
	LastSkippedAt *time.Time `json:"last_skipped_at,omitempty"`
}

type AnalyticsPeriod struct {
	Started          int `json:"started"`
	Completed        int `json:"completed"`
	Dismissed        int `json:"dismissed"`
	UniqueStarted    int `json:"unique_started"`
	ReachedFinalStep int `json:"reached_final_step"`
}

type TourAnalytics struct {
	TourId           uuid.UUID       `json:"tour_id"`
	TourVersionId    uuid.UUID       `json:"tour_version_id"`
	Started          int             `json:"started"`
	Completed        int             `json:"completed"`
	Dismissed        int             `json:"dismissed"`
	CompletionRate   float64         `json:"completion_rate"`
	UniqueStarted    int             `json:"unique_started"`
	ReachedFinalStep int             `json:"reached_final_step"`
	Recent           AnalyticsPeriod `json:"recent"`
	Previous         AnalyticsPeriod `json:"previous"`
	Steps            []StepAnalytics `json:"steps"`
}

type EventRepositoryInterface interface {
	Record(ctx context.Context, event TourEvent) (bool, error)
	Analytics(ctx context.Context, tourId, versionId uuid.UUID) (*TourAnalytics, error)
}
