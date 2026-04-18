import moment from "moment";

export const formatMessageTime = (value) => moment(value).format("h:mm A");

export const formatSessionDate = (value) => moment(value).format("MMM D, h:mm A");
