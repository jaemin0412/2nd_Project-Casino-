package com.project.casino.mapper;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Param;

public interface RoomTransitionAdMapper {
    @Insert("INSERT INTO room_transition_ad_impressions (playback_id, ad_code, destination_room, user_id) "
            + "SELECT #{playbackId}, ad_code, #{room}, #{userId} FROM room_transition_ads WHERE ad_code = #{adCode} "
            + "ON DUPLICATE KEY UPDATE playback_id = room_transition_ad_impressions.playback_id")
    int record(@Param("playbackId") String playbackId, @Param("adCode") String adCode,
               @Param("room") String room, @Param("userId") Long userId);
}
