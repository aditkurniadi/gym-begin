package http

import (
	"encoding/json"
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"
)

func uuidFromString(value string) (pgtype.UUID, error) {
	parsed, err := uuid.Parse(value)
	if err != nil {
		return pgtype.UUID{}, err
	}

	var result pgtype.UUID
	copy(result.Bytes[:], parsed[:])
	result.Valid = true
	return result, nil
}

func uuidString(value pgtype.UUID) string {
	if !value.Valid {
		return ""
	}
	return uuid.UUID(value.Bytes).String()
}

func dateFromTime(value time.Time) pgtype.Date {
	return pgtype.Date{Time: value, Valid: true}
}

func isoWeekStart(value time.Time) time.Time {
	utc := value.UTC()
	weekday := int(utc.Weekday())
	if weekday == 0 {
		weekday = 7
	}
	start := utc.AddDate(0, 0, -(weekday - 1))
	return time.Date(start.Year(), start.Month(), start.Day(), 0, 0, 0, 0, time.UTC)
}

func decodeStringSlice(raw []byte) []string {
	if len(raw) == 0 {
		return nil
	}

	var values []string
	if err := json.Unmarshal(raw, &values); err != nil {
		return nil
	}
	return values
}

func interfaceToFloat64(value any) float64 {
	switch typed := value.(type) {
	case nil:
		return 0
	case float64:
		return typed
	case float32:
		return float64(typed)
	case int:
		return float64(typed)
	case int32:
		return float64(typed)
	case int64:
		return float64(typed)
	case []byte:
		parsed, err := strconv.ParseFloat(string(typed), 64)
		if err == nil {
			return parsed
		}
	case string:
		parsed, err := strconv.ParseFloat(typed, 64)
		if err == nil {
			return parsed
		}
	case pgtype.Numeric:
		return numericToGoFloat64(typed)
	case *pgtype.Numeric:
		if typed == nil {
			return 0
		}
		return numericToGoFloat64(*typed)
	}
	parsed, err := strconv.ParseFloat(fmt.Sprint(value), 64)
	if err != nil {
		return 0
	}
	return parsed
}

func numericToGoFloat64(n pgtype.Numeric) float64 {
	if !n.Valid {
		return 0
	}
	val, err := n.Value()
	if err != nil || val == nil {
		return 0
	}
	switch v := val.(type) {
	case float64:
		return v
	case int64:
		return float64(v)
	default:
		f, _ := strconv.ParseFloat(fmt.Sprint(val), 64)
		return f
	}
}

func boolParam(value string) (pgtype.Bool, bool) {
	if strings.TrimSpace(value) == "" {
		return pgtype.Bool{}, false
	}
	parsed, err := strconv.ParseBool(value)
	if err != nil {
		return pgtype.Bool{}, false
	}
	return pgtype.Bool{Bool: parsed, Valid: true}, true
}

func numericFromFloat64(value float64) pgtype.Numeric {
	var numeric pgtype.Numeric
	_ = numeric.Scan(strconv.FormatFloat(value, 'f', 2, 64))
	return numeric
}
