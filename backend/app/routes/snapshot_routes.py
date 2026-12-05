for item in alert_dicts:
            alert = Alert(
                centre_id=centre_id,
                snapshot_id=snapshot.id,
                timestamp=effective_time,
                type=item["type"],
                reported_count=item["reported_count"],
                detected_count=item["detected_count"],
                missing_items=item["missing_items"],
                severity=item["severity"],
                status="pending",
                description=item["description"],
            )
            db.add(alert)
            created_alerts.append(alert)

        db.commit()
        db.refresh(snapshot)
        for alert in created_alerts:
            db.refresh(alert)
        if stored_ref != str(saved_path):
            delete_image(saved_path)  # cloud copy is saved, so drop the temporary local file
    except HTTPException:
        db.rollback()
        delete_image(saved_path)
        if stored_ref != str(saved_path):
            delete_image(stored_ref)
        raise
    except Exception as exc:
        db.rollback()
        delete_image(saved_path)
        if stored_ref != str(saved_path):
            delete_image(stored_ref)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Snapshot processing failed: {exc}",
        ) from exc

    return {
        "snapshot": snapshot,
        "detection": detection,
        "alerts": created_alerts,
    }


@router.get("/{snapshot_id}/image")
def get_snapshot_image(
    snapshot_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    snapshot = db.get(Snapshot, snapshot_id)
    if snapshot is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot not found"
        )

    ensure_centre_access(current_user, snapshot.centre_id)

    if is_cloud_ref(snapshot.file_path):
        try:
            data, content_type = fetch_cloudinary_image(snapshot.file_path)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot image not found"
            ) from exc
        return Response(content=data, media_type=content_type)

    file_path = Path(snapshot.file_path)
    if not file_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot image not found"
        )

    return FileResponse(path=file_path, media_type=content_type_for_path(file_path))
